import {User} from "../../dashboard/page"
type prof ={
    user: User;
}
export function Profile({username, email ,twoFactorEnabled}){

    return (
        <div>
            <h1> THIS IS TESTING PROFILE </h1>
            <h5>this is the name of user {username}</h5>
            <h5>this the email {email}</h5>
            <h5>this boloan {twoFactorEnabled}</h5>
        </div>

    );
}