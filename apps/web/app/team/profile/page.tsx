import { ChevronLeft, Image } from 'lucide-react';



export default function ProfileCardTeam(){

    return (
        <div className="mt-10   flex flex-col justify-center     " >
            <div className=" w-120 flex justify-center  text-fg-secondary   " >

                <ChevronLeft className="w-3 h-3 translate-y-1.5 mx-1" />
             <a className="font-serif underline underline-offset-auto  " href='/team' >back to team</a>
            </div>
            <div  className='w-120 flex justify-center  text-fg-secondary    ' >
                <Image className='border border-border rounded-full  ' width={55} height={55}  />

            </div>
        </div>
    );
}