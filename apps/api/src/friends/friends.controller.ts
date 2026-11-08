import {
    Controller,
    Get, // get data from server
    Body,
    Post, // send data to server
    Patch, // update data on server
    Param,
    Query,
    Delete, // delete data from server
    Request,
    UseGuards,
} from '@nestjs/common';
import { FriendsService } from './friends.service';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccessTokenPayload } from '../auth/jwt.strategy';
import { DiscoverFriendsQueryDto } from './dto/discover-friends.query';

/* we add a new node to interface ExpressRequest (struct), because Jwt set user id here (extend) */
interface AuthenticatedRequest extends ExpressRequest {
    user: AccessTokenPayload;
}

@Controller('friends')

/* Jwt catch the http request before arrivals (Route Handel)
and he search in Authorization or cookie
and he check the correction of the token use private key, extraction the (sub)
and set the info into (req.user) */
@UseGuards(JwtAuthGuard)

export class FriendsController {
    /* Dependency Injection is (Receiver) not Creation
    Why because Controller -> Service -> PrismaService, PrismaService he need a open connection and enviromment variables, that is so hard to do it every time */
    constructor(private readonly friendsService: FriendsService) {}

    @Post('request')
    /* async, like a Promise the data well be recieve ASAP, if using (awit) */
    async sendRequest(
        @Request() req: AuthenticatedRequest, 
        @Body('addresseeId') addresseeId: string
    ) {
        return this.friendsService.sendFriendRequest(req.user.sub, addresseeId);
    }

    @Patch(':requestId/accept')
    async acceptRequest(
        @Request() req: AuthenticatedRequest, 
        @Param('requestId') requestId: string
    ) {
        return this.friendsService.acceptFriendRequest(req.user.sub, requestId);
    }

    @Delete(':requestId')
    async rejectRequest(
        @Request() req: AuthenticatedRequest, 
        @Param('requestId') requestId: string
    ) {
        return this.friendsService.rejectOrCancelRequest(req.user.sub, requestId);
    }

    @Delete('block/:targetUserId')
    async unblockUser(
        @Request() req: AuthenticatedRequest, 
        @Param('targetUserId') targetUserId: string
    ) {
        return this.friendsService.unblockUser(req.user.sub, targetUserId);
    }

    @Get()
    async getFriends(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getFriendsList(req.user.sub);
    }

    @Get('discover')
    async discoverUsers(
        @Request() req: AuthenticatedRequest,
        @Query() query: DiscoverFriendsQueryDto,
    ) {
        return this.friendsService.discoverUsers(req.user.sub, query.page, query.limit);
    }

    @Get('requests/pending')
    async getPendingRequests(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getPendingRequests(req.user.sub);
    }

    @Post('block/:targetUserId')
    async blockUser(
        @Request() req: AuthenticatedRequest, 
        @Param('targetUserId') targetUserId: string
    ) {
        return this.friendsService.blockUser(req.user.sub, targetUserId);
    }

    @Get('requests/outgoing')
    async getOutgoingPendingRequests(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getOutgoingPendingRequests(req.user.sub);
    }

    @Get('blocked')
    async getBlockedUsers(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getBlockedUsers(req.user.sub);
    }

    @Get('search')
    async searchUsers(
        @Request() req: AuthenticatedRequest,
        @Query('q') query: string // like args, url?query=searchTerm
    ) {
        return this.friendsService.searchUsers(req.user.sub, query);
    }
}
