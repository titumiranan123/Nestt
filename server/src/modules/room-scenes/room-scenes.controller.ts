import {Body,Controller,Delete,Get,HttpCode,Param,ParseUUIDPipe,Post,Put,Query,UseGuards,UseInterceptors,Req,UploadedFile} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {MODEL_LIMIT,type ModelMultipartFile} from '../uploads/model-upload.js';
import {UploadsService} from '../uploads/uploads.service.js';
import type {AuthRequest} from '../../common/guards/jwt-auth.guard.js';
import {RoleEnum} from '@prisma/client';
import {ApiPolicy} from '../../common/api-policy/api-policy.js';
import {InvalidatePublicCache} from '../../common/api-policy/public-cache.js';
import {RequirePermissions} from '../../common/decorators/permissions.decorator.js';
import {Roles} from '../../common/decorators/roles.decorator.js';
import {JwtAuthGuard} from '../../common/guards/jwt-auth.guard.js';
import {RolesGuard} from '../../common/guards/roles.guard.js';
import {PermissionsGuard} from '../../common/guards/permissions.guard.js';
import {ZodValidationPipe} from '../../common/pipes/zod-validation.pipe.js';
import {roomSceneFiltersSchema,saveRoomSceneSchema,type RoomSceneFilters,type SaveRoomScene} from './room-scenes.schemas.js';
import {RoomScenesService} from './room-scenes.service.js';
@Controller('admin/room-scenes')
@InvalidatePublicCache('content')
@UseGuards(JwtAuthGuard,RolesGuard,PermissionsGuard)
@Roles(RoleEnum.SUPER_ADMIN,RoleEnum.ADMIN,RoleEnum.MANAGER,RoleEnum.SUPPORT)
export class AdminRoomScenesController {
  constructor(private readonly scenes:RoomScenesService, private readonly uploads:UploadsService) {}
  @Post('model-uploads/:id') @RequirePermissions('website:create') @UseInterceptors(FileInterceptor('file',{limits:{fileSize:MODEL_LIMIT+1,fields:0}}))
  uploadModel(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@UploadedFile() file?:ModelMultipartFile) {return this.uploads.uploadModel(req.authUserId,id,file);}
  @Get() @RequirePermissions('website:read') list() {return this.scenes.list();}
  @Get(':id') @RequirePermissions('website:read') get(@Param('id',ParseUUIDPipe) id:string) {return this.scenes.get(id);}
  @Post() @RequirePermissions('website:create') create(@Body(new ZodValidationPipe(saveRoomSceneSchema)) body:SaveRoomScene) {return this.scenes.save(body);}
  @Put(':id') @RequirePermissions('website:update') update(@Param('id',ParseUUIDPipe) id:string,@Body(new ZodValidationPipe(saveRoomSceneSchema)) body:SaveRoomScene) {return this.scenes.save(body,id);}
  @Delete(':id') @HttpCode(204) @RequirePermissions('website:delete') remove(@Param('id',ParseUUIDPipe) id:string) {return this.scenes.remove(id);}
}
@Controller('public/room-scenes') @ApiPolicy('public','public-read')
export class PublicRoomScenesController {
  constructor(private readonly scenes:RoomScenesService) {}
  @Get() list(@Query(new ZodValidationPipe(roomSceneFiltersSchema)) filters:RoomSceneFilters) {return this.scenes.publicList(filters);}
  @Get(':slug') get(@Param('slug') slug:string) {return this.scenes.publicGet(slug);}
}
