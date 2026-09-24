import { Injectable } from '@nestjs/common';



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

  findOne(id: number) {
    return `This action returns a #${id} avatar`;
  }


  remove(id: number) {
    return `This action removes a #${id} avatar`;
  }
}
