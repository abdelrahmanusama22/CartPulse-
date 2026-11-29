import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Ruler } from 'lucide-react';

type Unit = 'cm' | 'in';

interface TopMeasurement {
  size: string;
  chestCm: number;
  lengthCm: number;
  shoulderCm: number;
}

interface TrouserMeasurement {
  size: string;
  waistCm: number;
  hipCm: number;
  inseamCm: number;
}

const TOP_MEASUREMENTS: TopMeasurement[] = [
  { size: 'XS', chestCm: 108, lengthCm: 67, shoulderCm: 51 },
  { size: 'S', chestCm: 114, lengthCm: 69, shoulderCm: 53 },
  { size: 'M', chestCm: 120, lengthCm: 71, shoulderCm: 55 },
  { size: 'L', chestCm: 126, lengthCm: 73, shoulderCm: 57 },
  { size: 'XL', chestCm: 132, lengthCm: 75, shoulderCm: 59 },
  { size: 'XXL', chestCm: 138, lengthCm: 77, shoulderCm: 61 },
];

const TROUSER_MEASUREMENTS: TrouserMeasurement[] = [
  { size: 'XS', waistCm: 74, hipCm: 100, inseamCm: 76 },
  { size: 'S', waistCm: 79, hipCm: 105, inseamCm: 77 },
  { size: 'M', waistCm: 84, hipCm: 110, inseamCm: 78 },
  { size: 'L', waistCm: 89, hipCm: 115, inseamCm: 79 },
  { size: 'XL', waistCm: 95, hipCm: 121, inseamCm: 80 },
  { size: 'XXL', waistCm: 101, hipCm: 127, inseamCm: 80 },
];

function formatMeasurement(cm: number, unit: Unit): string {
  if (unit === 'cm') return `${cm} cm`;
  const inches = Math.round((cm / 2.54) * 10) / 10;
  return `${inches.toFixed(1)} in`;
}

export function SizeGuidePage() {
  const [unit, setUnit] = useState<Unit>('cm');

  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="pt-6 pb-8 text-[11px] text-[#73706A]">
          <ol className="flex items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#141414] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#141414]">Size guide</li>
          </ol>
        </nav>

        {/* Header & Unit Toggle */}
        <section className="pb-10 border-b border-[#E2DFD8] flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
              Fit &amp; proportions
            </p>
            <h1 className="text-[38px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.03] text-[#141414]">
              Size guide.
            </h1>
            <p className="mt-3 text-[13px] text-[#73706A] max-w-[440px]">
              All measurements below are flat-garment specifications in our signature relaxed cut.
            </p>
          </div>

          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex border border-[#D8D4CC] bg-[#FAF8F4] p-1 w-fit"
          >
            <button
              type="button"
              onClick={() => setUnit('cm')}
              aria-pressed={unit === 'cm'}
              className={`px-4 py-1.5 text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                unit === 'cm'
                  ? 'bg-[#141414] text-[#F5F3EE]'
                  : 'text-[#73706A] hover:text-[#141414]'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setUnit('in')}
              aria-pressed={unit === 'in'}
              className={`px-4 py-1.5 text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer ${
                unit === 'in'
                  ? 'bg-[#141414] text-[#F5F3EE]'
                  : 'text-[#73706A] hover:text-[#141414]'
              }`}
            >
              inches
            </button>
          </div>
        </section>

        {/* Tops Table */}
        <section className="pt-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1">
                01 &middot; Tops
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
                Relaxed &amp; Boxy Tops (Tees, Hoodies, Overshirts)
              </h2>
            </div>
            <span className="text-[11px] text-[#73706A]">Tolerance: &plusmn;1.5 cm</span>
          </div>

          <div className="overflow-x-auto border border-[#E2DFD8] bg-[#FAF8F4]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DFD8] bg-[#E8E5DE]/60 text-[10px] uppercase tracking-[0.14em] text-[#73706A]">
                  <th className="py-3.5 px-5 font-medium">Size</th>
                  <th className="py-3.5 px-5 font-medium">Chest (Circumference)</th>
                  <th className="py-3.5 px-5 font-medium">Body Length</th>
                  <th className="py-3.5 px-5 font-medium">Shoulder Width</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD8] text-[13px] tabular-nums">
                {TOP_MEASUREMENTS.map((row) => (
                  <tr key={row.size} className="hover:bg-[#F5F3EE]/80 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#141414]">{row.size}</td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.chestCm, unit)}
                    </td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.lengthCm, unit)}
                    </td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.shoulderCm, unit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Trousers Table */}
        <section className="pt-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1">
                02 &middot; Bottoms
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
                Relaxed Straight-Leg Trousers
              </h2>
            </div>
            <span className="text-[11px] text-[#73706A]">Mid-rise, full straight leg</span>
          </div>

          <div className="overflow-x-auto border border-[#E2DFD8] bg-[#FAF8F4]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DFD8] bg-[#E8E5DE]/60 text-[10px] uppercase tracking-[0.14em] text-[#73706A]">
                  <th className="py-3.5 px-5 font-medium">Size</th>
                  <th className="py-3.5 px-5 font-medium">Waist</th>
                  <th className="py-3.5 px-5 font-medium">Hip</th>
                  <th className="py-3.5 px-5 font-medium">Inseam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD8] text-[13px] tabular-nums">
                {TROUSER_MEASUREMENTS.map((row) => (
                  <tr key={row.size} className="hover:bg-[#F5F3EE]/80 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#141414]">{row.size}</td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.waistCm, unit)}
                    </td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.hipCm, unit)}
                    </td>
                    <td className="py-3.5 px-5 text-[#141414]">
                      {formatMeasurement(row.inseamCm, unit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* How to Measure & Fit Notes */}
        <section className="pt-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-[#E2DFD8] bg-[#FAF8F4] p-7 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <Ruler className="w-4 h-4 text-[#141414]" strokeWidth={1.6} />
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#141414]">
                How to measure
              </h3>
            </div>
            <dl className="space-y-3.5 text-[13px]">
              <div>
                <dt className="font-medium text-[#141414]">Chest</dt>
                <dd className="text-[#73706A] mt-0.5 leading-relaxed">
                  Lay your favourite tee flat, measure straight across 2 cm below the armhole, and
                  double the figure.
                </dd>
              </div>
              <div>
                <dt className="font-medium text-[#141414]">Body length</dt>
                <dd className="text-[#73706A] mt-0.5 leading-relaxed">
                  Measure vertically from the highest point of the shoulder seam down to the bottom
                  hem.
                </dd>
              </div>
              <div>
                <dt className="font-medium text-[#141414]">Shoulder width</dt>
                <dd className="text-[#73706A] mt-0.5 leading-relaxed">
                  Measure straight across the back from left shoulder seam to right shoulder seam.
                </dd>
              </div>
              <div>
                <dt className="font-medium text-[#141414]">Waist &amp; inseam</dt>
                <dd className="text-[#73706A] mt-0.5 leading-relaxed">
                  Measure around your natural mid-waist where your trousers sit, and from the crotch
                  seam down to the ankle hem.
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-[#E8E5DE] border border-[#DFDCD4] p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
                Fit notes
              </p>
              <h3 className="text-[22px] font-semibold tracking-[-0.025em] text-[#141414]">
                Choose your usual size for an easy, relaxed drape.
              </h3>
              <div className="mt-4 space-y-3 text-[13px] leading-[1.7] text-[#5A5751]">
                <p>
                  Every VAYRO top is cut with intentional room through the chest and a subtly
                  dropped shoulder so the heavyweight cotton holds an effortless silhouette without
                  clinging.
                </p>
                <p>
                  Prefer a closer, more tailored shoulder line? Take one size down. Between sizes or
                  wanting an unmistakable oversized proportion? Stay true to size or size up one.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#D4D0C8] flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-3 h-10 px-5 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium transition-colors"
              >
                <span>Shop the edit</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </Link>
              <Link
                to="/contact"
                className="text-[12px] font-medium text-[#141414] underline underline-offset-4 hover:opacity-70 transition-opacity"
              >
                Unsure between sizes? Ask us
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
