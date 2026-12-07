#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/30e17fa86f1adcb36faaffbb170205b97f42d00d7fa2333a7a623f2178c805fb/contract';
import endContract from '../../snapshots/30e17fa86f1adcb36faaffbb170205b97f42d00d7fa2333a7a623f2178c805fb/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createExtension({ schema: 'public', extension: 'pg_stat_statements' }),
      this.createExtension({ schema: 'public', extension: 'prisma_postgres' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'lead_source',
        members: ['website', 'whatsapp', 'walk_in', 'call', 'referral'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'school_type',
        members: ['preschool', 'k12', 'college'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'user_role',
        members: ['super_admin', 'school_admin', 'clerk', 'counselor'],
      }),
      this.createTable({
        schema: 'public',
        table: 'achievements',
        columns: [
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('display_order', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('group_label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('image_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('rank_badge', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('score_or_title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('session', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('student_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'achievements_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'admission_enquiries',
        columns: [
          col('assigned_to', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('class_applying_for', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('idempotency_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('next_follow_up_at', 'timestamp(6)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('parent_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('phone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('source', '"lead_source"', {
            notNull: true,
            default: lit('website'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'lead_source' } },
          }),
          col('stage_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('student_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'admission_enquiries_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'crm_stages',
        columns: [
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_final', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('position', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'crm_stages_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'disclosure_docs',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('display_order', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('file_size_label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('file_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'disclosure_docs_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'enquiry_logs',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('enquiry_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('remark', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'enquiry_logs_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'faculty',
        columns: [
          col('bio', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('department', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('designation', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('display_order', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('experience', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_published', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('photo_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('qualification', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'faculty_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'gallery_items',
        columns: [
          col('category', 'text', {
            notNull: true,
            default: lit('Events'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('event_date', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('image_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_published', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'gallery_items_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'notices',
        columns: [
          col('attachment_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('category', 'text', {
            notNull: true,
            default: lit('General'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_published', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('notice_date', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'notices_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'programs',
        columns: [
          col('category', 'text', {
            notNull: true,
            default: lit('General'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('display_order', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('duration_or_age', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('eligibility', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fee_summary', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('intake', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('is_published', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('syllabus_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'programs_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'schools',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('custom_domain', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('disclosure_info', 'jsonb', {
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('enabled_modules', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('institution_content', 'jsonb', {
            default: lit({}),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('logo_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('marquee_text', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('phone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('school_type', '"school_type"', {
            notNull: true,
            default: lit('k12'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'school_type' } },
          }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('theme_config', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('timings', 'jsonb', { default: lit({}), codecRef: { codecId: 'pg/jsonb@1' } }),
          col('whatsapp', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'schools_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'tc_records',
        columns: [
          col('admission_no', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('class_last_studied', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('father_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('file_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_verified', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('issue_date', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('school_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('student_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tc_number', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'tc_records_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('created_at', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('password_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', '"user_role"', {
            notNull: true,
            default: lit('clerk'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'user_role' } },
          }),
          col('school_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'users_pkey' })],
      }),
      this.addUnique({
        schema: 'public',
        table: 'admission_enquiries',
        constraint: 'admission_enquiries_idempotency_key_unique',
        columns: ['idempotency_key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'achievements',
        index: 'achievements_school_group_idx',
        columns: ['school_id', 'group_label'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'admission_enquiries',
        index: 'enquiries_followup_idx',
        columns: ['school_id', 'next_follow_up_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'admission_enquiries',
        index: 'enquiries_school_stage_idx',
        columns: ['school_id', 'stage_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'disclosure_docs',
        index: 'disclosure_school_idx',
        columns: ['school_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'enquiry_logs',
        index: 'enquiry_logs_enquiry_idx',
        columns: ['enquiry_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'faculty',
        index: 'faculty_school_idx',
        columns: ['school_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'gallery_items',
        index: 'gallery_school_cat_idx',
        columns: ['school_id', 'category'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'notices',
        index: 'notices_school_pub_idx',
        columns: ['school_id', 'is_published'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'programs',
        index: 'programs_school_cat_idx',
        columns: ['school_id', 'category'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'schools',
        index: 'schools_domain_idx',
        columns: ['custom_domain'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'schools',
        index: 'schools_slug_idx',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'tc_records',
        index: 'tc_school_number_idx',
        columns: ['school_id', 'tc_number'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'users_email_idx',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'users_school_idx',
        columns: ['school_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'achievements',
        foreignKey: {
          name: 'achievements_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'admission_enquiries',
        foreignKey: {
          name: 'admission_enquiries_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'crm_stages',
        foreignKey: {
          name: 'crm_stages_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'disclosure_docs',
        foreignKey: {
          name: 'disclosure_docs_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'enquiry_logs',
        foreignKey: {
          name: 'enquiry_logs_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'enquiry_logs',
        foreignKey: {
          name: 'enquiry_logs_user_id_users_id_fk',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'faculty',
        foreignKey: {
          name: 'faculty_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'gallery_items',
        foreignKey: {
          name: 'gallery_items_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notices',
        foreignKey: {
          name: 'notices_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'programs',
        foreignKey: {
          name: 'programs_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tc_records',
        foreignKey: {
          name: 'tc_records_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'users',
        foreignKey: {
          name: 'users_school_id_schools_id_fk',
          columns: ['school_id'],
          references: { schema: 'public', table: 'schools', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
