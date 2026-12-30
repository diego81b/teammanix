import { Module } from '@nestjs/common';
import { CertificatesModule } from '../certificates/certificates.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { CallupsController } from './callups.controller';
import { CallupsService } from './callups.service';
import { MineController } from './mine.controller';
import { MineService } from './mine.service';
import { ResponsesController } from './responses.controller';
import { ResponsesService } from './responses.service';

@Module({
  imports: [PermissionsModule, CertificatesModule],
  controllers: [CallupsController, ResponsesController, MineController],
  providers: [CallupsService, ResponsesService, MineService],
  exports: [ResponsesService],
})
export class CallupsModule {}
