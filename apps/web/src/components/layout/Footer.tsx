import { Link } from 'react-router-dom'
import { ShoppingBag, Facebook, Twitter, Instagram } from 'lucide-react'

const links = {
  Browse:  [{ l: 'All Listings', t: '/search' }, { l: 'Electronics', t: '/search?categoryId=electronics' }, { l: 'Vehicles', t: '/search?categoryId=vehicles' }, { l: 'Property', t: '/search?categoryId=property' }, { l: 'Fashion', t: '/search?categoryId=fashion' }],
  Selling: [{ l: 'Post Free Ad', t: '/dashboard/listings/new' }, { l: 'Dashboard', t: '/dashboard' }, { l: 'Create Account', t: '/auth/register' }],
  Support: [{ l: 'Help Center', t: '#' }, { l: 'Safety Tips', t: '#' }, { l: 'Contact Us', t: '#' }, { l: 'Privacy Policy', t: '#' }],
  Company: [{ l: 'About Us', t: '#' }, { l: 'Blog', t: '#' }, { l: 'Careers', t: '#' }, { l: 'Terms', t: '#' }],
}

export function Footer() {
  return (
    <footer className="bg-brand-900 text-gray-400">
      {/* Top CTA strip */}
      <div className="border-b border-white/10">
        <div className="container py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-white font-bold text-lg">Ready to start selling?</p>
            <p className="text-gray-500 text-sm">Post your first ad free — reach buyers all over Ethiopia</p>
          </div>
          <Link
            to="/auth/register"
            className="shrink-0 bg-accent-500 hover:bg-accent-600 text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
          >
            Get Started Free →
          </Link>
        </div>
      </div>

      <div className="container py-14">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-accent-500 flex items-center justify-center">
                <ShoppingBag size={16} className="text-white" />
              </div>
              <span className="font-extrabold text-white text-lg">
                Ethio<span className="text-accent-400">Market</span>
              </span>
            </Link>
            <p className="text-sm text-gray-500 leading-relaxed mb-3">
              Ethiopia's trusted marketplace for buying and selling anything.
            </p>
            <p className="text-sm text-gray-600 font-amharic">ኢትዮጵያ ማርኬት</p>
            <div className="flex gap-3 mt-4">
              {[Facebook, Twitter, Instagram].map((Icon, i) => (
                <a key={i} href="#" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-500 hover:text-white transition-colors">
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {Object.entries(links).map(([heading, items]) => (
            <div key={heading}>
              <h4 className="text-xs font-bold uppercase tracking-widest text-gray-300 mb-4">{heading}</h4>
              <ul className="space-y-2.5">
                {items.map(({ l, t }) => (
                  <li key={l}>
                    <Link to={t} className="text-sm text-gray-500 hover:text-white transition-colors">{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
          <p>© {new Date().getFullYear()} EthioMarket · Made in Ethiopia 🇪🇹</p>
          <p>All prices in Ethiopian Birr (ETB)</p>
        </div>
      </div>
    </footer>
  )
}
