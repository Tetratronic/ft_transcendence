import { 
    Controller, 
    Get, 
    Post, 
    Patch, 
    Delete, 
    Param, 
    UseGuards, 
    Request 
} from '@nestjs/common';
import { FriendsService } from './friends.service';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
    user: {
        id: string;
    };
}

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
    constructor(private readonly friendsService: FriendsService) {}

    @Post('request/:addresseeId')
    async sendRequest(
        @Request() req: AuthenticatedRequest, 
        @Param('addresseeId') addresseeId: string
    ) {
        return this.friendsService.sendFriendRequest(req.user.id, addresseeId);
    }

    @Patch('accept/:requestId')
    async acceptRequest(
        @Request() req: AuthenticatedRequest, 
        @Param('requestId') requestId: string
    ) {
        return this.friendsService.acceptFriendRequest(req.user.id, requestId);
    }

    @Delete('request/:requestId')
    async rejectRequest(
        @Request() req: AuthenticatedRequest, 
        @Param('requestId') requestId: string
    ) {
        return this.friendsService.rejectOrCancelRequest(req.user.id, requestId);
    }

    @Get()
    async getFriends(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getFriendsList(req.user.id);
    }

    @Get('requests/pending')
    async getPendingRequests(@Request() req: AuthenticatedRequest) {
        return this.friendsService.getPendingRequests(req.user.id);
    }

    @Post('block/:targetUserId')
    async blockUser(
        @Request() req: AuthenticatedRequest, 
        @Param('targetUserId') targetUserId: string
    ) {
        return this.friendsService.blockUser(req.user.id, targetUserId);
    }
}
