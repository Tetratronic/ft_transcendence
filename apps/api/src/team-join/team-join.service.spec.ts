import { Test, TestingModule } from '@nestjs/testing';
import { TeamJoinService } from './team-join.service';

describe('TeamJoinService', () => {
  let service: TeamJoinService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TeamJoinService],
    }).compile();

    service = module.get<TeamJoinService>(TeamJoinService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
