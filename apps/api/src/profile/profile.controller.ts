import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Req} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { updateAvatar } from './dto/update-avatar.dto';
// import { AccessTokenPayload } from 'src/auth/jwt.strategy';


// POST   /profile                  → create (or handled automatically at registration)
// GET    /profile/me               → get your own profile (full detail)
// GET    /profile/:id              → get another user's public profile
// GET    /profile                  → list all profiles (paginated)
// GET    /profile/search?name=x    → search profiles
// PATCH  /profile/me               → update your own profile
// PATCH  /profile/me/avatar        → upload/update avatar image
// DELETE /profile/me               → delete (soft-delete) your own profile

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // @Post()
  // create(@Body() createProfileDto: CreateProfileDto, userId: string) {
  //   return this.profileService.create(userId, createProfileDto);
  // }

  @Get('all')
  findAll() {
    try{
      return this.profileService.findAll();

    }
    catch(error){
      return {message: "No users found"}
    }
  }
  //try catch to hndle erors of uer not found or data base empty 
  // i should do some validation and input dtos 
  // is should hanlde some auth from users 
  /// i should handle when user deleted from profile endpoint it should be deleted from users and his data should gone 
  // and else for update 
  @UseGuards(JwtAuthGuard)
  @Delete('me')
  async deleteMyProfile(@Req() request:Request & { user: AccessTokenPayload }){
    try{
      console.log("delete me  ");
       console.log(request.user.sub);
      return await  this.profileService.deleteMyProfile(request.user.sub);
    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @Get('user')
  async searchUser(@Query('user') user:string ){
    try{
      console.log("user getting ", user)
      return await this.profileService.getUser(user);
    }
    catch(error){
      console.log("error in get user");
      return (error);
    }
  }
  @Get("search")
  async search(@Query('name') name: string) {
    try{
      return await this.profileService.search(name)
      
    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @UseGuards(JwtAuthGuard) 
  @Patch('me/avatar')
  async updateAvatar(@Body() imageUrl: updateAvatar, @Req() request:Request & { user: AccessTokenPayload }) {
    try {
      
    console.log("search avatar  ");
      return await this.profileService.updateUrl(imageUrl, request.user.sub);

    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @UseGuards(JwtAuthGuard)  
  @Get('me')
  async getMyProfile(@Req() request:Request & { user: AccessTokenPayload }){
    try{
      console.log("get user me ")
      console.log(request.user.sub);
      return await  this.profileService.findMyProfile(request.user.sub);
    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @UseGuards(JwtAuthGuard) 
  @Patch('me')
async getMyProfileUpdate(@Body() updateProfileDto: UpdateProfileDto, @Req() request:Request & { user: AccessTokenPayload }){


  try{
    console.log("patch me   ");
    return  await this.profileService.updateMYprofile(request.user.sub, updateProfileDto);
  }
  catch(error){
    return {message: "User not found"}
  }
}


@Get(':id')
async findOne(@Param('id') id: string) {
  try{
    console.log("find id ");
    return await this.profileService.findOne(id);

  }
  catch(error){
    return {message: "User not found"}
  }
}

@Patch(':id')
async update(@Param('id') id: string, @Body() updateProfileDto: UpdateProfileDto) {
  try{
    console.log("update id ");
    return await this.profileService.update(id, updateProfileDto);

  }
  catch(error){
    return {message: "User not found"}
  }
}

@Delete(':id')
async remove(@Param('id') id: string) {
  try{
          console.log("delete id  ");
    return await this.profileService.remove(id);

  }
  catch(error){
    return {message: "User not found"}
  }
}
}
