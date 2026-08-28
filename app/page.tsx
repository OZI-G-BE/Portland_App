import Card from "@/components/card/page";
import Image from "next/image";


const metadata = [{title:"Alca Plast", category: "Alca_Plast_Items", image: "/path/to/faucet.jpg"}, {title:"Jaquar", category: "Jaquar_Items", image: "/path/to/sink.jpg"}, {title:"show", category: "Showers", image: "/path/to/shower.jpg"}, {title:"toile", category: "Toilets", image: "/path/to/toilet.jpg"}, {title:"Accessories", category: "Accessories", image: "/path/to/accessories.jpg"}];

export default function Home() {
  return (
    <>
    <h1 className=" text-4xl font-semibold leading-10 tracking-tight text-center my-3 text-black dark:text-zinc-50">
      Welcome to Portland
        </h1>
   <div className="grid max-gap-4 grid-cols-2 items-center justify-items-center min-h-screen py-2 px-auto bg-gray-100 dark:bg-zinc-900">
        {metadata.map((item, index) => (
          <Card key={index} title={item.title} category={item.category} image={item.image} />
        ))}
      </div>

       
   
    </>
   );
}
