import { ChevronLeft, Image } from 'lucide-react';



export default function ProfileCardTeam(){

    return (
   <div className="mt-10 flex flex-col items-center flex-wrap  ">
        <div className="w-[80%] flex text-fg-secondary ">
            <ChevronLeft className="w-3 h-3 translate-y-1.5 mx-1" />
            <a className="font-serif underline underline-offset-auto" href="/team">
            back to team
            </a>
        </div>

        <div className="w-[80%] p-1 m-1 border border-border bg-surface-raised text-fg-secondary">
            <div className="w-full flex m-1  text-fg-secondary">
            <Image
                className="border border-border rounded-full"
                width={55}
                height={55}
            
               
            />
            <p className='m-1 text-fg font-sans ' >team name</p>
            <img
                src="https://flagcdn.com/w40/fr.png"
                width={33}
                height={20}
                alt="France flag"
                className="border-2  flex ml-auto  rounded-lg  m-2"
            />
            </div>
            <div className='flex justify-start '>

                <p className='m-1 border border-border bg-surface-raised w-fit p-1 h-fit rounded-full font-serif ' >pwn</p>
                <p className='m-1 border border-border bg-surface-raised w-fit p-1 rounded-full font-serif ' >reverse</p>
            </div>
    </div>
    <div className='  w-[80%] mt-2  gap-2  h-140 flex ' >
        <div className='h-full w-1/3  border bg-surface-raised text-fg-secondary ' >
            <div className=' m-2  ' >
                <label>about</label>
                <p>Binary exploitation crew grinding pwn and reversing challenges. We scrim every Sunday and split writeups after every CTF.</p>
            </div>
                <div className=' m-2   ' >
                <label>ranking</label>
                <span className='ml-auto float-right '>#3</span>
            </div>
            <div className=' m-2   ' >
                <label>members</label>
                <span className='ml-auto float-right '>5</span>
            </div>
             <div className=' m-2   ' >
                <label>status</label>
                <span className='ml-auto float-right '>closed</span>
            </div>
              <div className=' m-2  ' >
                <label>requirement to join</label>
                <p>Solved at least 3 pwn challenges on any major CTF, or vouched by a current member.</p>
            </div>
        </div>
        <div className='h-full flex-1 border ' >
            hi
        </div>
    </div>
</div>
    );
}