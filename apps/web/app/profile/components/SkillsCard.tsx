


export default function SkillCard({ skill }:{skill: string}){

    return (

        <div className="w-50vh text-[13px] text-fg-secondary rounded-full ml-4  bg-surface-elevated border  border-border p-3">
            {skill}
        </div>

    );
}