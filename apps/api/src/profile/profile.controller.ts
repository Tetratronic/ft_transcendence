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
    return this.profileService.findAll();
  }
  @UseGuards(JwtAuthGuard)
  @Delete('me')
  async deleteMyProfile(@Req() request: Request & { user: AccessTokenPayload }) {
    return await this.profileService.deleteMyProfile(request.user.sub);
  }

  @Get('search')
  async search(@Query('name') name: string) {
    return await this.profileService.search(name);
  }
  @UseGuards(JwtAuthGuard)
  @Patch('me/avatar')
  async updateAvatar(
    @Body() imageUrl: updateAvatar,
    @Req() request: Request & { user: AccessTokenPayload },
  ) {
    return await this.profileService.updateUrl(imageUrl, request.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyProfile(@Req() request: Request & { user: AccessTokenPayload }) {
    return await this.profileService.findMyProfile(request.user.sub);
  }
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  async getMyProfileUpdate(
    @Body() updateProfileDto: UpdateProfileDto,
    @Req() request: Request & { user: AccessTokenPayload },
  ) {
    return await this.profileService.updateMYprofile(
      request.user.sub,
      updateProfileDto,
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return await this.profileService.findOne(id);
  }
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateProfileDto,
    @Req() request: Request & { user: AccessTokenPayload },
  ) {
    return await this.profileService.update(
      id,
      updateProfileDto,
      request.user.sub,
    );
  }
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Req() request: Request & { user: AccessTokenPayload },
  ) {
    return await this.profileService.remove(id, request.user.sub);
  }
}
