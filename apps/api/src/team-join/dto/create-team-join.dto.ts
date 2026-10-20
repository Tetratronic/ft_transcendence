// model TeamJoin{
//   id          String @default(cuid())
//   TeamName    String
//   senderName  String
//   status      RequestType? @default(PENDING)
//   createdAt   DateTime @default(now())
//   expireDate  DateTime 
//   teamId      String 
//   team  Teams @relation(fields: [teamId], references: [id], onDelete: Cascade)
//   senderId    String 
//   sender User @relation("sender", fields: [senderId], references: [id]) 
//   @@unique([teamId, senderId])

import { IsString } from "class-validator";
import { RequestType } from "@prisma/client"

export class CreateTeamJoinDto {

    @IsString()
    TeamName!: string;
    @IsString()
    senderName!: string;
    @IsString()
    status!: RequestType ;
    
    
}
