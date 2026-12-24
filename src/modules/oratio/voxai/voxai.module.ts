import { Module } from "@nestjs/common"
import { VoxAiService } from "./voxai.service"
import { VoxAiController } from "./voxai.controller"
import { VoxAiCron } from "./voxai.cron"
import { VoxRateLimiter } from "./guards/vox.rate-limiter"
import { LiturgicalCalendarService } from "./services/liturgical-calendar.service"
import { VoxAppGuideService } from './services/vox-app-guide.service'
import { VoxKnowledgeService } from "./services/vox-knowledge.service"
import { ActivityModule } from "../activity/activity.module"

@Module({
 imports: [ActivityModule],
 controllers:[VoxAiController],
 providers:[VoxAiService, VoxRateLimiter, LiturgicalCalendarService, VoxKnowledgeService, VoxAppGuideService, VoxAiCron]
})
export class VoxAiModule{}