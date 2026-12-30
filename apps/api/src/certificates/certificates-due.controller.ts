import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import type { AuthContext } from '../common/auth-context';
import { AdminOnly, CurrentAuth } from '../common/decorators';
import { CertificatesDueService } from './certificates-due.service';

/** The per-season route is not admin only: the permission `certificates.status` in the team of the season decides. */
@Controller()
export class CertificatesDueController {
  constructor(private readonly due: CertificatesDueService) {}

  @Get('seasons/:id/certificates-due')
  ofSeason(@CurrentAuth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.due.ofSeason(a, id);
  }

  @Get('certificates/club-summary')
  @AdminOnly()
  club(@CurrentAuth() a: AuthContext) {
    return this.due.club(a);
  }
}
