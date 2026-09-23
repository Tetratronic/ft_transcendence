

import { extname } from "path";

import { diskStorage }  from "multer"
import { BadRequestException } from "@nestjs/common";
import {  randomUUID} from 'crypto'


export const  AvatarStorage =  diskStorage ({

    destination : './upload/avatar',

    filename: (red, filename, callback(){
        
    })

})