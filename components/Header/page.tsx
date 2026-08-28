import Image from "next/image";
import Link from "next/link";

export default function Header() {
  return (
<nav className="flex items-center justify-between w-full px-4 bg-white border-b border-gray-200 dark:bg-zinc-900 dark:border-zinc-700">
          <Link href="/">
            <Image 
              src="/portland_dark_logo.png" 
              alt="Portland_Logo" 
              width={150} 
              height={40} 
            />
          </Link>
          
          <div className="flex gap-8 items-center">
            <Link href="#" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition">
              Products
            </Link>
            <Link href="#" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition">
              About
            </Link>
            <Link href="#" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition">
              Contact
            </Link>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              Shop
            </button>
          </div>
        </nav>
  )
}