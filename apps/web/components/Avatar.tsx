
import Image from "next/image"

type User = {
    url: string
    name: string 
}
export default function DisplayImage({url, name } : User){

    return (<Image
    
        src={url}
        alt={`${name} user profile image`}
        width={100}
        height={104}
        className="flex justify-center border border-border-strong object-cover grayscale"
    
    />)

}