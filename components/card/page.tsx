import Link from "next/link";

export default function Card(props: { category: string; image: string; title: string }) {
  return (
  <>  
  <Link href={`/products/${props.category}`} className="no-underline">
  <div className="max-w-sm rounded overflow-hidden shadow-lg bg-white dark:bg-zinc-800 my-5 transition-all duration-300 hover:shadow-2xl hover:scale-105 hover:bg-gray-50 dark:hover:bg-zinc-700 cursor-pointer">
      <img className="w-full" src={props.image} alt="Card image" />
      <div className="px-6 py-4 m-auto  ">
        <div className="font-bold text-xl mb-2 text-gray-900 dark:text-gray-100">{props.title}</div>
        <p className="text-gray-700 dark:text-gray-300 text-base">
         browse our selection of {props.title.toLowerCase()} for your home or business
        </p>
      </div>
      <div className="px-6 pt-4 pb-2">
        {/* <span className="inline-block bg-gray-200 dark:bg-zinc-700 rounded-full px-3 py-1 text-sm font-semibold text-gray-700 dark:text-gray-300 mr-2 mb-2">
           </span> */}
           </div>
           </div> 
           </Link>
  </>
            )}