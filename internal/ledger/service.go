package ledger

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

type Service struct {
	repo   Repository
	secret string
}

func NewService(repo Repository, signingSecret string) *Service {
	return &Service{
		repo:   repo,
		secret: signingSecret,
	}
}

// AppendOrderBlockTx seals an order snapshot into the ledger inside an active PostgreSQL transaction.
func (s *Service) AppendOrderBlockTx(ctx context.Context, tx pgx.Tx, snapshot OrderSnapshot) (Block, error) {
	return s.repo.AppendOrderBlockTx(ctx, tx, snapshot, s.secret)
}

// BackfillUnrecordedOrders seals any existing orders not yet recorded in order_ledger_blocks.
func (s *Service) BackfillUnrecordedOrders(ctx context.Context) (int, error) {
	return s.repo.BackfillUnrecordedOrders(ctx, s.secret)
}

// VerifyOrder performs live cryptographic verification for a single order against its ledger block and predecessor.
func (s *Service) VerifyOrder(ctx context.Context, orderID string) (OrderVerificationResult, error) {
	snapshot, err := s.repo.GetOrderSnapshotByID(ctx, orderID)
	if err != nil {
		return OrderVerificationResult{}, err
	}

	expectedOrderHash := ComputeOrderHash(snapshot)

	block, err := s.repo.GetBlockByOrderID(ctx, snapshot.OrderID)
	if errors.Is(err, ErrBlockNotFound) {
		return OrderVerificationResult{
			Verified:          false,
			Status:            StatusUnrecorded,
			Reason:            "This order has not been sealed into the cryptographic ledger.",
			OrderID:           snapshot.OrderID,
			OrderNumber:       snapshot.OrderNumber,
			ExpectedOrderHash: expectedOrderHash,
			HMACValid:         false,
			ChainLinkValid:    false,
		}, nil
	}
	if err != nil {
		return OrderVerificationResult{}, err
	}

	chainLinkValid := false
	var chainReason string
	if block.BlockIndex == 1 {
		chainLinkValid = block.PreviousHash == GenesisHash
		if !chainLinkValid {
			chainReason = fmt.Sprintf("Genesis block #1 expected previous_hash %q but found %q.", GenesisHash, block.PreviousHash)
		}
	} else if block.BlockIndex > 1 {
		prevBlock, prevErr := s.repo.GetBlockByIndex(ctx, block.BlockIndex-1)
		if errors.Is(prevErr, ErrBlockNotFound) {
			chainLinkValid = false
			chainReason = fmt.Sprintf("Preceding block #%d is missing from the ledger chain.", block.BlockIndex-1)
		} else if prevErr != nil {
			return OrderVerificationResult{}, prevErr
		} else {
			chainLinkValid = block.PreviousHash == prevBlock.BlockHash
			if !chainLinkValid {
				chainReason = fmt.Sprintf("Block #%d previous_hash does not match block #%d block_hash.", block.BlockIndex, prevBlock.BlockIndex)
			}
		}
	} else {
		chainReason = fmt.Sprintf("Invalid block index %d.", block.BlockIndex)
	}

	expectedBlockHash := ComputeBlockHash(block.BlockIndex, block.OrderID, block.OrderHash, block.RecordedAt, block.PreviousHash)
	blockHashValid := block.BlockHash == expectedBlockHash
	orderHashValid := block.OrderHash == expectedOrderHash
	hmacValid := VerifyHMAC(block.BlockHash, block.HMACSignature, s.secret)

	recordedAt := NormalizeTimestamp(block.RecordedAt)
	status, reason := evaluateBlockStatus(orderHashValid, blockHashValid, hmacValid, chainLinkValid, chainReason)

	return OrderVerificationResult{
		Verified:          status == StatusVerified,
		Status:            status,
		Reason:            reason,
		BlockIndex:        block.BlockIndex,
		OrderID:           block.OrderID,
		OrderNumber:       block.OrderNumber,
		RecordedAt:        &recordedAt,
		OrderHash:         block.OrderHash,
		ExpectedOrderHash: expectedOrderHash,
		PreviousHash:      block.PreviousHash,
		BlockHash:         block.BlockHash,
		HMACValid:         hmacValid,
		ChainLinkValid:    chainLinkValid,
	}, nil
}

// VerifyChain audits every block from Block #1 to the chain head.
func (s *Service) VerifyChain(ctx context.Context) (ChainVerificationResult, error) {
	blocks, err := s.repo.ListAllBlocksOrdered(ctx)
	if err != nil {
		return ChainVerificationResult{}, err
	}

	orderIDs := make([]string, 0, len(blocks))
	for _, b := range blocks {
		orderIDs = append(orderIDs, b.OrderID)
	}

	snapshots, err := s.repo.ListOrderSnapshotsByIDs(ctx, orderIDs)
	if err != nil {
		return ChainVerificationResult{}, err
	}

	tampered := make([]TamperedBlockInfo, 0)
	summaries := make([]ChainBlockSummary, 0, len(blocks))
	verifiedCount := 0

	expectedPrevHash := GenesisHash
	for idx, block := range blocks {
		expectedIndex := int64(idx + 1)

		chainLinkValid := block.BlockIndex == expectedIndex && block.PreviousHash == expectedPrevHash
		var chainReason string
		if block.BlockIndex != expectedIndex {
			chainReason = fmt.Sprintf("Expected sequential block #%d but found block #%d.", expectedIndex, block.BlockIndex)
		} else if block.PreviousHash != expectedPrevHash {
			chainReason = fmt.Sprintf("Block #%d previous_hash does not match preceding block hash.", block.BlockIndex)
		}

		snap, hasSnap := snapshots[block.OrderID]
		orderHashValid := hasSnap && block.OrderHash == ComputeOrderHash(snap)
		expectedBlockHash := ComputeBlockHash(block.BlockIndex, block.OrderID, block.OrderHash, block.RecordedAt, block.PreviousHash)
		blockHashValid := block.BlockHash == expectedBlockHash
		hmacValid := VerifyHMAC(block.BlockHash, block.HMACSignature, s.secret)

		status, reason := evaluateBlockStatus(orderHashValid, blockHashValid, hmacValid, chainLinkValid, chainReason)
		if !hasSnap {
			status = StatusOrderDataTampered
			reason = "Referenced order row is missing from the orders table."
		}

		isOK := status == StatusVerified
		if isOK {
			verifiedCount++
		} else {
			tampered = append(tampered, TamperedBlockInfo{
				BlockIndex:  block.BlockIndex,
				OrderID:     block.OrderID,
				OrderNumber: block.OrderNumber,
				Status:      status,
				Reason:      reason,
			})
		}

		summaries = append(summaries, ChainBlockSummary{
			BlockIndex:   block.BlockIndex,
			OrderID:      block.OrderID,
			OrderNumber:  block.OrderNumber,
			RecordedAt:   NormalizeTimestamp(block.RecordedAt),
			PreviousHash: block.PreviousHash,
			BlockHash:    block.BlockHash,
			Verified:     isOK,
			Status:       status,
			Reason:       reason,
		})

		expectedPrevHash = block.BlockHash
	}

	return ChainVerificationResult{
		Valid:          len(tampered) == 0,
		TotalBlocks:    len(blocks),
		VerifiedBlocks: verifiedCount,
		TamperedBlocks: tampered,
		Blocks:         summaries,
	}, nil
}

func evaluateBlockStatus(orderHashValid, blockHashValid, hmacValid, chainLinkValid bool, chainReason string) (string, string) {
	switch {
	case !orderHashValid:
		return StatusOrderDataTampered, "Live order payload does not match the sealed SHA-256 order_hash recorded at checkout."
	case !blockHashValid:
		return StatusBlockHashMismatch, "Stored block_hash does not match the recomputed SHA-256 block payload."
	case !hmacValid:
		return StatusHMACSignatureInvalid, "HMAC-SHA256 signature is invalid; block appears modified or re-hashed without the server signing secret."
	case !chainLinkValid:
		if chainReason == "" {
			chainReason = "Block previous_hash does not link cleanly to the preceding block."
		}
		return StatusChainLinkBroken, chainReason
	default:
		return StatusVerified, "Order payload, SHA-256 hash chain, and HMAC-SHA256 signature match."
	}
}
