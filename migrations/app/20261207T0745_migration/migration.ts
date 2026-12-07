#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/30e17fa86f1adcb36faaffbb170205b97f42d00d7fa2333a7a623f2178c805fb/contract';
import startContract from '../../snapshots/30e17fa86f1adcb36faaffbb170205b97f42d00d7fa2333a7a623f2178c805fb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/4eedd12aea0bc8c35742f078d58bd7f104d3a4d611742609b03780170af2b9d9/contract';
import endContract from '../../snapshots/4eedd12aea0bc8c35742f078d58bd7f104d3a4d611742609b03780170af2b9d9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [];
  }
}

MigrationCLI.run(import.meta.url, M);
