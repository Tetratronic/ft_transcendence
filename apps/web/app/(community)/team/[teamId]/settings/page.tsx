'use client'
import InputForm from "@/components/InputForm";
import BioCard from "@/components/bioCard";
import InputImage from "@/components/inputImage";
import SpecializationMultiSelect from "../../components/checkboxChoices";
import SubmitCard from "@/components/submitButtons"
import CountrySelect from "../../components/countrySelection"
import SelectOption from "../../components/selectOptions";
import { useState, useEffect } from "react";
import router, { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { API_URL } from "@/lib/api";

type User = {
    userName: string;
    id: string,
    email:string,
}
export default function TeamSettingsPage({ params }: { params: Promise<{ teamId: string }> }) {

    const [FormValue, SetFormInfo] = useState({
        name: "",
        bio: "",
        image: "",
        status: false,
        ranking: "",
        country: "",
        requirement: "",
        category: [] as string[],
    })

    const [imageUploaded, setImageUploaded] = useState(false);
    const [imageError, setImageError] = useState<string | null>(null);
    const  [error, setError] = useState(false);
    const [user, setUser]  = useState<User | null>();
    const router  = useRouter();
    useEffect(() => {
        async function loadTeam() {
            const { teamId } = await params;
            const res = await fetch(`http://localhost:3001/team/${teamId}`, { cache: "no-store" });
            const teamObj = await res.json();
            console.log(teamObj)
            console.log("team name", teamObj.name)
            SetFormInfo({
                name: teamObj[0].name ,
                bio: teamObj[0].bio ,
                image: teamObj[0].imageUrl ?? "",
                status: teamObj[0].status ?? false,
                ranking: teamObj[0].ranking ?? "",
                country: teamObj[0].country ?? "",
                requirement: teamObj[0].requirement ?? "",
                category: teamObj[0].category ?? [],
            });
            // alert(FormValue);
            console.log("form", FormValue);
        }
        loadTeam();
    }, []);
   
    useEffect(() => {
     fetch(`${API_URL}/auth/me`, { credentials: "include" })
       .then((response) => { if (!response.ok) throw new Error("Unauthenticated"); return response.json() as Promise<User>; })
       .then(setUser)
       .catch(() => router.replace("/login"));
   }, [router]); 

   console.log("user",user)

    function handleForm(field: string, value: any) {
        SetFormInfo((prev) => ({ ...prev, [field]: value }));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(false);
        const router = useRouter();
        const payload = {
            name: FormValue.name,
            bio: FormValue.bio,
            category: FormValue.category,
            ranking: FormValue.ranking,
            requirement: FormValue.requirement,
            image: FormValue.image,
            country: FormValue.country,
            status: FormValue.status
        };
        console.log(JSON.stringify(payload))

        try {
            const response = await fetch("http://localhost:3001/team/create", {
                method: "POST",
                credentials: "include",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            const json = await response.json()
            alert(json.message);
            console.log(json);
            if (response.ok) {
                console.log("create team")
               router.push("/team")
            }
        }
        catch (error) {
            setError(true);
            console.log("error in create team ", error);
        }
    }

    async function submitTheImage(file: File) {
        const form = new FormData()
        form.append("image", file);
        setImageUploaded(false);
        setImageError(null);

        try {
            const response = await fetch("http://localhost:3001/avatar", {
                method: "POST",
                body: form
            })
            if (response.ok) {
                const json = await response.json();
                handleForm("image", json.url);
                setImageUploaded(true);
            }
            else {
                console.log("error in request ");
                setImageError("Upload failed, please try again");
                throw new Error("Error in submit image")
            }
        }
        catch (error) {
            console.log("log error", error);
            setImageError("Upload failed, please try again");
        }
    }

    return (
        <AppShell>
        <div className="   flex justify-center  top-1.5 p-8 "  >
            <form onSubmit={handleSubmit} className="w-1/2      p-3 bg-surface-raised border border-border " >
                <InputForm
                    check={true}
                    onChange={(value: string) => (handleForm("name", value))}
                    name="name"
                    placeHolder={FormValue.name}
                    value={FormValue.name}
                    type="text"
                    textContent="Team Name"
                />
                <BioCard
                    check={false}
                    onChAnge={(value: string) => (handleForm("requirement", value))}
                    name="requirement"
                    placeHolder={FormValue.requirement}
                    value={FormValue.requirement}
                    type="text"
                    textContent="requirements"
                />
                <BioCard placeHolder={FormValue.bio}
                    check={true}
                    textContent="Team Bio"
                    onChAnge={(str: string) => handleForm("bio", str)}
                    value={FormValue.bio} />

                <SpecializationMultiSelect
                    setArray={handleForm}
                />
                <InputForm
                    check={false}
                    textContent="invite friends "
                    value="text"
                    name="friends"
                    type="text"
                    id="friends"
                    placeHolder="search by username"
                />
                <InputForm
                    check={true}
                    textContent="ranking "
                    value={FormValue.ranking && "ranking"}
                    name="ranking"
                    onChange={(str: string) => handleForm("ranking", str)}
                    type="text"
                    id="ranking"
                    placeHolder={FormValue.ranking}
                />

                <InputImage placeHolder="put image"
                     previewUrl={`http://localhost:3001/avatar/${FormValue.image}`}
                    textContent="upload image"
                    id="image"
                    onFileSelect={submitTheImage}
                    forH=""
                />

                {imageUploaded && (
                    <p className="mt-2 text-sm text-success">✓ Photo uploaded successfully</p>
                )}
                {imageError && (
                    <p className="mt-2 text-sm text-danger">{imageError}</p>
                )}

                <CountrySelect func={handleForm} />
                <SelectOption func={handleForm} />
                <SubmitCard button1="Create Team" button2="Cancel" />
                
            </form>
                {error && ( <span>Error in create user because </span>)}
        </div>
        </AppShell>
    )
}

function setUser(value: any) {
    throw new Error("Function not implemented.");
}
