// Public API of the admin/ledger module.
// Other modules and the app shell import from here, never from deep paths.
export { LedgerChainModal } from './presentation/components/LedgerChainModal';
export { LedgerProofPanel } from './presentation/components/LedgerProofPanel';
export { useVerifyAdminChain } from './presentation/hooks/useLedger';
export type { ChainVerificationResult } from './domain/entities';
