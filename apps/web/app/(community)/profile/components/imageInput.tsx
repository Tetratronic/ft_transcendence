import { apiFetch } from "@/lib/api-client";
type Type = {
    file: File | undefined,
    setImageError: (str: string | null)=>void,
     setImageUploaded: (str: true | false)=>void 
}

export default async function submitTheImage(arg: Type) {
        const form = new FormData()
        // form.append("image", arg.file);
        arg.setImageUploaded(false);
        arg.setImageError(null);

        try {
            const response = await apiFetch("/avatar", {
                method: "POST",
                body: form
            })
            if (response.ok) {
                const json = await response.json();
                // handleForm("image", json.url);
                arg.setImageUploaded(true);
            }
            else {
                console.log("error in request ");
                arg.setImageError("Upload failed, please try again");
                throw new Error("Error in submit image")
            }
        }
        catch (error) {
            console.log("log error", error);
            arg.setImageError("Upload failed, please try again");
        }
    }
