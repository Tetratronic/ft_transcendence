import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Req} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { AccessTokenPayload } from 'src/auth/jwt.strategy';
// import { AccessTokenPayload } from 'src/auth/jwt.strategy';


// POST   /profile                  → create (or handled automatically at registration)
// GET    /profile/me               → get your own profile (full detail)
// GET    /profile/:id              → get another user's public profile
// GET    /profile                  → list all profiles (paginated)
// GET    /profile/search?name=x    → search profiles
// PATCH  /profile/me               → update your own profile
// PATCH  /profile/me/avatar        → upload/update avatar image
// DELETE /profile/me               → delete (soft-delete) your own profile
// POST	/teams	Create a team (creator becomes owner automatically)
// GET	/teams	List all teams (paginated)
// GET	/teams/:id	Get one team's details
// GET	/teams/:id/members	List members of a team
// POST	/teams/:id/join	Join a team
// POST	/teams/:id/leave	Leave a team
// PATCH	/teams/:id	Update team (owner only)
// DELETE	/teams/:id	Delete team (owner only)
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
  @Get(':id')
  findOne(@Param('id') id: string) {
    try{
      return this.profileService.findOne(id);

    }
    catch(error){
      return {message: "User not found"}
    }
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProfileDto: UpdateProfileDto) {
    try{
      return this.profileService.update(id, updateProfileDto);

    }
    catch(error){
      return {message: "User not found"}
    }
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    try{
      return this.profileService.remove(id);

    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @Get("search")
  search(@Query('name') name: string) {
    try{
      return this.profileService.search(name)

    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @UseGuards(JwtAuthGuard) 
  @Patch('me/avatar')
  updateAvatar(@Body() Url: string, @Req() request:Request & { user: AccessTokenPayload }) {
    try {
      return this.profileService.updateUrl(Url, request.user.sub);

    }
    catch(error){
      return {message: "User not found"}
    }
  }
  @UseGuards(JwtAuthGuard)  
  @Get('me')
  getMyProfile(@Req() request:Request & { user: AccessTokenPayload }){
    try{
     
      return this.profileService.findMyProfile(request.user.sub);
    }
    catch(error){
      return {message: "User not found"}
    }
}
@UseGuards(JwtAuthGuard) 
@Patch('me')
getMyProfileUpdate(@Body() updateProfileDto: UpdateProfileDto, @Req() request:Request & { user: AccessTokenPayload }){

  try{
    return this.profileService.updateMYprofile(request.user.sub, updateProfileDto);
  }
  catch(error){
    return {message: "User not found"}
  }
}
@UseGuards(JwtAuthGuard)
@Delete('me')
deleteMyProfile(@Req() request:Request & { user: AccessTokenPayload }){
  try{
    return this.profileService.remove(request.user.sub);
  }
  catch(error){
    return {message: "User not found"}
  }
}


}
