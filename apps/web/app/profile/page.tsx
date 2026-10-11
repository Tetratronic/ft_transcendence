
import ProfileCard from "./components/ProfileCard";
import SkillCard from "./components/SkillsCard";
export default function ProfilePage(){

   
    return (
        <div>
            <div>

            <ProfileCard
            imageUrl="/zoro.webp"
            name="ziko"
            userName="zel-yama"
            followers={44}
            following={33}
            postCount={3333}
            bio="Security researcher specializing in binary 
            exploitation and reverse engineering. CTF player 
            since 2018. Team: Binary Saints."
            />
            </div>
            <div className="flex w-[68%] " >
            <SkillCard skill="Binary Exploitation" />
             <SkillCard skill="Reverse Engineering
" />
            </div>
        </div>
    )
}