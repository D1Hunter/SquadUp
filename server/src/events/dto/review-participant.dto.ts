import { IsIn } from 'class-validator';

export class ReviewParticipantDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';
}
