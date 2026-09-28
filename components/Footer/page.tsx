  import Link from 'next/link';

  export default function Footer() {
    return (
<footer  className="w-full bg-gray-900 text-gray-300 dark:bg-black">
          <div className="max-w-7xl mx-auto px-4 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
              <div>
                <h3 className="font-semibold text-white mb-4">About Portland</h3>
                <p className="text-sm">Clear and simple bathroom solutions for your home or business.</p>
              </div>
            
              <div>
                <h3 className="font-semibold text-white mb-4">Support</h3>
                <ul className="space-y-2 text-sm">
                  <li><Link href="/about" className="hover:text-white transition">About Portland</Link></li>
                  <li><Link href="/contact" className="hover:text-white transition">Contact us</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-white mb-4">Contact</h3>
                <ul className="space-y-2 text-sm">
                  <li>Email: dt@satkaygroup.com</li>
                  <li>Phone: +234 810 626 4946</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-gray-800 pt-8 flex justify-between items-center text-sm">
              <p>&copy; 2026 Portland. All rights reserved.</p>
            </div>
          </div>
        </footer>)}