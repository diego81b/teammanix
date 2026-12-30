import { Controller, Get } from '@nestjs/common';
import type { AuthContext } from '../common/auth-context';
import { CurrentAuth } from '../common/decorators';
import { MineService } from './mine.service';

@Controller('callups')
export class MineController {
  constructor(private readonly service: MineService) {}

  @Get('mine')
  mine(@CurrentAuth() a: AuthContext) {
    return this.service.mine(a);
  }
}
