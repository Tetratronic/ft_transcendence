import { 
    Controller, 
    Get, 
    Post, 
    Patch, 
    Delete, 
    Param, 
    UseGuards, 
    Request, 
    Body,
    Query
} from '@nestjs/common';
import { FriendsService } from './friends.service';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
    user: {
        sub: string;
    };
}

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
    constructor(private readonly friendsService: FriendsService) {}

    @Post('request')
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
        @Query('q') query: string
    ) {
        return this.friendsService.searchUsers(req.user.sub, query);
    }
}
