import { Injectable } from '@nestjs/common';

import type { Response  } from 'express';
import { unlink } from 'fs';
import { fileURLToPath } from 'url';

@Injectable()
export class AvatarService {
  

  
  create(file: Express.Multer.File) {
    if (!file){

      return {message: "no file submitted "}
    }
    
    return {url: file.filename} ;
  }

  findAll() {
    return `This action returns all avatar`;
  }

  findOne(image: string, res :Response) {
    return res.sendFile(image, { root: "./upload", })
  }
  remove(image: string) {
    try{
      unlink(image, ()=>{
        
      })
      return {message: "image deleted secessfully "}; 
    }
    catch(error){
      return {message: "Error in deleting image", error}

    }
  }
}
