import { Body, ConflictException, Controller, Get, Header, HttpCode, Post, BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { RequireAction } from '../../auth/access.js';
import { JevCredentials } from './jev-credentials.js';
import { JEV_KEY_MAX_BYTES } from './jev-key-value.js';

const setKeySchema = z.strictObject({
  key: z.string().min(1).max(JEV_KEY_MAX_BYTES).regex(/^[\x21-\x7e]+$/),
});

/** Admin-operated replacement for the local CLI on hosted deployments.
 * Shares the RAM-only credential state; never reads, echoes or logs the key.
 */
@Controller('admin/jev')
@RequireAction('jev.key')
export class JevAdminController {
  constructor(private readonly credentials: JevCredentials) {}

  @Get('status')
  @Header('Cache-Control', 'private, no-store')
  status() {
    return { configured: this.credentials.status().configured };
  }

  @Post('key')
  @HttpCode(204)
  @Header('Cache-Control', 'private, no-store')
  set(@Body() body: unknown) {
    const parsed = setKeySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Invalid credential input.');
    const current = this.credentials.status();
    try {
      this.credentials.update(current.instanceId, current.revision, parsed.data.key);
    } catch {
      throw new ConflictException('Credential state changed; inspect status and retry deliberately.');
    }
  }
}
