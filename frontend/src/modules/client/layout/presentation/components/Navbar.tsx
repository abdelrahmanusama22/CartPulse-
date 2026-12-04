import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User, X } from 'lucide-react';
import { useBag } from '@/modules/client/cart';
import { useCustomerAuth } from '@/modules/client/auth';

const NAV_LINKS = [
  { label: 'New in', to: '/shop?sort=newest', key: 'new' },
  { label: 'Shop all', to: '/shop', key: 'all' },
  { label: 'The essentials', to: '/shop?collection=essentials', key: 'essentials' },
  { label: 'Our story', to: '/our-story', key: 'story' },
];

export function Navbar() {
  const { totalCount, openBag } = useBag();
  const { customer } = useCustomerAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
  };

  const params = new URLSearchParams(location.search);
  const activeSort = params.get('sort');
  const activeCollection = params.get('collection');

  const isActiveLink = (key: string) => {
    if (key === 'story') {
      return location.pathname === '/our-story';
    }
    if (location.pathname !== '/shop') return false;
    if (key === 'new') return activeSort === 'newest' && !activeCollection;
    if (key === 'essentials') return activeCollection === 'essentials';
    if (key === 'all') return activeSort !== 'newest' && activeCollection !== 'essentials';
    return false;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F5F3EE]/95 backdrop-blur-sm border-b border-[#E2DFD8]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-start text-[#141414] font-bold text-[20px] sm:text-[22px] tracking-[-0.04em] leading-none select-none"
          aria-label="VAYRO Home"
        >
          <span>VAYRO</span>
          <span className="text-[9px] font-medium ml-0.5 mt-0.5 leading-none">&reg;</span>
        </Link>

        {/* Center: Navigation Links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((item) => {
            const active = isActiveLink(item.key);
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`relative text-[12px] tracking-[0.01em] py-1 transition-colors ${
                  active
                    ? 'text-[#141414] font-medium after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[1.5px] after:bg-[#141414]'
                    : 'text-[#5A5751] hover:text-[#141414]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Utility Icons */}
        <div className="flex items-center gap-4 sm:gap-5 text-[#141414]">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="p-1 hover:opacity-65 transition-opacity cursor-pointer"
            aria-label="Search pieces"
          >
            {searchOpen ? <X className="w-[17px] h-[17px]" strokeWidth={1.6} /> : <Search className="w-[17px] h-[17px]" strokeWidth={1.6} />}
          </button>

          <Link
            to={customer ? '/account' : '/login'}
            className="relative p-1 hover:opacity-65 transition-opacity"
            aria-label={customer ? `Account (${customer.full_name})` : 'Sign in'}
            title={customer ? customer.full_name : 'Sign in'}
          >
            <User className="w-[17px] h-[17px]" strokeWidth={1.6} />
            {customer && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#141414]"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={openBag}
            className="inline-flex items-center gap-2 hover:opacity-70 transition-opacity cursor-pointer"
            aria-label={`Open bag with ${totalCount} items`}
          >
            <ShoppingBag className="w-[17px] h-[17px]" strokeWidth={1.6} />
            <span className="hidden sm:inline text-[12px] font-normal text-[#141414]">Bag</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#E8E5DE] text-[#141414] text-[10px] font-medium leading-none">
              {totalCount}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Minimal Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E2DFD8] bg-[#F5F3EE]">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-3.5 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#73706A] shrink-0" strokeWidth={1.6} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tees, hoodies, cargo pants, overshirts..."
              autoFocus
              className="w-full bg-transparent text-[13px] text-[#141414] placeholder:text-[#73706A] focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  navigate('/shop');
                }}
                className="text-[11px] text-[#73706A] hover:text-[#141414] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="text-[11px] uppercase tracking-[0.12em] font-medium text-[#141414] px-3 py-1.5 border border-[#141414] hover:bg-[#141414] hover:text-[#F5F3EE] transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
