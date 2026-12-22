import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './common/prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { MembersModule } from './members/members.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { CalendarModule } from './calendar/calendar.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from './common/guards/permissions.guard.js';
import { ContractRequiredGuard } from './common/guards/contract-required.guard.js';
import { ActivitiesModule } from './activities/activities.module.js';
import { RolesModule } from './roles/roles.module.js';
import { ContractsModule } from './contracts/contracts.module.js';
import { ConversationsModule } from './conversations/conversations.module.js';
import { AuditModule } from './audit/audit.module.js';
import { EmailModule } from './email/email.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../.env'] }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    EmailModule,
    PrismaModule,
    AuthModule,
    MembersModule,
    ProjectsModule,
    TasksModule,
    CalendarModule,
    NotificationsModule,
    ActivitiesModule,
    RolesModule,
    ContractsModule,
    ConversationsModule,
    AuditModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: ContractRequiredGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
