import { sql } from 'drizzle-orm';
import {
  uniqueIndex,
  bigint,
  integer,
  jsonb,
  serial,
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
} from 'drizzle-orm/pg-core';

export const readinessChecks = pgTable('readiness_check', {
  id: text().primaryKey(),
  message: text().notNull(),
});

export const users = pgTable('mv_user', {
  id: uuid().defaultRandom().primaryKey(),
  registeredAt: timestamp({withTimezone:true}),
  email: text().unique().notNull(),
  password: text(),
  verified: boolean().default(false).notNull(),
  google: text().unique(),
  platform: text(),
  producer: boolean().notNull().default(false),
});
export const customerAddresses = pgTable('customer_address', {
  id: uuid().defaultRandom().primaryKey(),
  owner: uuid().notNull().references(() => users.id),
  category: text().notNull(),
  address: text().notNull(),
  province: text(),
  isDefault: boolean().notNull().default(false),
}, (t) => [uniqueIndex('one_default_customer_address').on(t.owner).where(sql`${t.isDefault}`)]);

export const phoneChecks = pgTable('customer_phone', {
  owner: uuid().primaryKey().references(() => users.id),
  phone: text().notNull(),
  codeHash: text(),
  expires: timestamp({ withTimezone: true }),
  verifiedAt: timestamp({ withTimezone: true }),
});

export const keys = pgTable('mv_key', {
  digest: text().primaryKey(),
  userId: uuid()
    .references(() => users.id)
    .notNull(),
  kind: text().notNull(),
  expires: timestamp({ withTimezone: true }).notNull(),
});
export const applications = pgTable('seller_application', {
  id: serial().primaryKey(),
  owner: uuid()
    .notNull()
    .references(() => users.id),
  state: text().notNull(),
  profile: jsonb().$type<Record<string, string>>().notNull(),
  files: jsonb().$type<Record<string, { key: string; size: number; type: string }>>().notNull(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
  reason: text(),
});
export const shops = pgTable('mv_shop', {
  id: uuid().defaultRandom().primaryKey(),
  owner: uuid()
    .notNull()
    .unique()
    .references(() => users.id),
  registration: text().notNull().unique(),
  activatedAt: timestamp({ withTimezone: true }),
  application: integer()
    .notNull()
    .references(() => applications.id),
});
export const productionSites = pgTable('production_site', {
  producer: uuid().primaryKey().references(() => users.id), province: text().notNull(), address: text().notNull(),
});

export const cooperativeRecords = pgTable('cooperative_record', {
  id: uuid().defaultRandom().primaryKey(),
  producer: uuid().notNull().references(() => users.id),
  cooperative: uuid().notNull().references(() => shops.id),
  kind: text().notNull(), status: text().notNull(), sender: text().notNull(),
  province: text(), address: text(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
  changed: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex('one_active_cooperative').on(t.producer).where(sql`${t.kind} = 'membership' and ${t.status} = 'active'`),
  uniqueIndex('one_cooperative_consent').on(t.producer, t.cooperative).where(sql`${t.kind} = 'consent'`),
  uniqueIndex('one_pending_cooperative_membership').on(t.producer, t.cooperative).where(sql`${t.kind} = 'membership' and ${t.status} = 'pending'`)]);

export const products = pgTable('catalog_product', {
  id: uuid().defaultRandom().primaryKey(),
  shop: uuid().notNull().references(() => shops.id),
  producer: uuid().notNull().references(() => users.id),
  draft: jsonb().$type<import('./catalog-draft').ProductContent>().notNull(),
  published: jsonb().$type<import('./catalog-draft').ProductContent>(),
  confirmed: boolean().notNull().default(false),
  localApproval:timestamp({withTimezone:true}),
  reviewState:text().notNull().default('pending'),
  submittedAt:timestamp({withTimezone:true}).notNull().defaultNow(),
  reviewedAt:timestamp({withTimezone:true}),
  feedback:text(),
  salesPaused: boolean().notNull().default(false),
});

export const productCertificates = pgTable('product_oco_certificate', {
  id: uuid().defaultRandom().primaryKey(),
  product: uuid().notNull().references(() => products.id),
  certificate: text().notNull(),
  stars: integer().notNull(),
  startsAt: timestamp({ withTimezone: true }).notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  superseded:boolean().default(false).notNull(),
  revoked: boolean().notNull().default(false),
}, (t) => [uniqueIndex('product_oco_certificate_reference').on(t.product, t.certificate)]);

export const productDuplicateDecisions = pgTable('product_duplicate_decision', {
  left: uuid().notNull().references(() => products.id),
  right: uuid().notNull().references(() => products.id),
  equivalent: boolean().notNull(),
}, (t) => [uniqueIndex('unique_product_duplicate_pair').on(t.left, t.right)]);

export const productSkus = pgTable('catalog_sku', {
  id: uuid().defaultRandom().primaryKey(),
  product: uuid().notNull().references(() => products.id),
  shop: uuid().notNull().references(() => shops.id),
  code: text().notNull(),
  price: integer().notNull(),
  package: text().notNull(),
  grams: integer().notNull(),
  photo: text(),
}, (t) => [uniqueIndex('catalog_sku_shop_code').on(t.shop, t.code)]);

export const productCooperations = pgTable('product_cooperation', {
  id: uuid().defaultRandom().primaryKey(),
  product: uuid().notNull().references(() => products.id),
  cooperative: uuid().notNull().references(() => shops.id),
  sender: text().notNull(),
  status: text().notNull().default('pending'),
  originEvidence: text().notNull(),
  withdrawalBy: text(),
  stockPlan: text(),
  orderPlan: text(),
  changedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('one_open_product_cooperation').on(t.product, t.cooperative).where(sql`${t.status} in ('pending', 'active')`)]);

export const deliveryRoutes = pgTable('shop_delivery_route', {
  pickup:text().default('').notNull(),freshFee:integer().notNull().default(0),fragileFee:integer().notNull().default(0),
  shop: uuid().notNull().references(() => shops.id), province: text().notNull(), service: text().notNull(),
  hours: integer().notNull(), baseFee: integer().notNull(), feePerKg: integer().notNull(),
}, (t) => [uniqueIndex('shop_delivery_destination_service').on(t.shop, t.province, t.service)]);

export const inventoryLots = pgTable('inventory_lot', {
  id: uuid().defaultRandom().primaryKey(),
  sku: uuid().notNull().references(() => productSkus.id),
  code: text().notNull(),
  producer: uuid().references(() => users.id),
  scans:integer().default(0).notNull(),
  receivedQuantity: integer(),
  quantity: integer().notNull(),
  receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp({ withTimezone: true }),
  isolated: boolean().notNull().default(false),
}, (t) => [uniqueIndex('inventory_lot_sku_code').on(t.sku, t.code)]);

export const checkoutBatches = pgTable('checkout_batch', {
  id: uuid().defaultRandom().primaryKey(), owner: uuid().notNull().references(() => users.id),
  key: uuid().notNull(), request: text().notNull(), createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('checkout_owner_key').on(t.owner, t.key)]);

export const checkoutPayments = pgTable('checkout_payment', {
  id: uuid().defaultRandom().primaryKey(), batch: uuid().notNull().references(() => checkoutBatches.id),
  method: text().notNull(), amount: integer().notNull(), expiresAt: timestamp({ withTimezone: true }).notNull(),
  receivedAt: timestamp({ withTimezone: true }),
});

export const checkoutOrders = pgTable('checkout_order', {
  id: uuid().defaultRandom().primaryKey(), batch: uuid().notNull().references(() => checkoutBatches.id),
  shop: uuid().notNull().references(() => shops.id), payment: uuid().references(() => checkoutPayments.id),
  snapshot: jsonb().$type<import('./checkout').OrderSnapshot>().notNull(), total: integer().notNull(),
  status: text().notNull(), captured: integer().notNull().default(0), codCapturedAt: timestamp({ withTimezone: true }), reviewAmount: integer().notNull().default(0),
  expiresAt: timestamp({ withTimezone: true }),
  sellerConfirmedAt: timestamp({ withTimezone: true }), shippedAt: timestamp({ withTimezone: true }),
  deliveredAt: timestamp({ withTimezone: true }), completedAt: timestamp({ withTimezone: true }), tracking: text(),
  ocopSince: timestamp({ withTimezone: true }), ocopStage: text(),
});

export const checkoutHolds = pgTable('checkout_hold', {
  order: uuid().notNull().references(() => checkoutOrders.id), lot: uuid().notNull().references(() => inventoryLots.id),
  quantity: integer().notNull(),
}, (t) => [uniqueIndex('checkout_hold_lot_order').on(t.lot, t.order)]);

export const shippedLots = pgTable('checkout_shipped_lot', {
  order: uuid().notNull().references(() => checkoutOrders.id), lot: uuid().notNull().references(() => inventoryLots.id),
  sku: uuid().notNull().references(() => productSkus.id), quantity: integer().notNull(),
  producer: uuid().references(() => users.id),
}, (t) => [uniqueIndex('checkout_shipped_order_lot').on(t.order,t.lot)]);

export const orderCases = pgTable('checkout_case', {
  id: uuid().defaultRandom().primaryKey(), order: uuid().notNull().references(() => checkoutOrders.id),
  sku: uuid().notNull().references(() => productSkus.id), lot: uuid().references(() => inventoryLots.id),
  quantity: integer().notNull(), kind: text().notNull(), status: text().notNull(), reason: text().notNull(),
  evidence: jsonb().$type<{key:string;type:string}>(), response: text(), resolution: text(),
  createdAt: timestamp({withTimezone:true}).notNull().defaultNow(), resolvedAt: timestamp({withTimezone:true}),
}, (t) => [uniqueIndex('checkout_case_recalled_lot').on(t.order,t.lot)]);

export const refunds = pgTable('checkout_refund', {
  id: uuid().defaultRandom().primaryKey(), order: uuid().notNull().references(() => checkoutOrders.id),
  key: text().notNull(), method: text().notNull(), goods: integer().notNull(), shipping: integer().notNull(),
  status: text().notNull().default('pending'), reason: text().notNull(),
  case: uuid().references(() => orderCases.id), settlementRef: text(),
  createdAt: timestamp({withTimezone:true}).notNull().defaultNow(), completedAt: timestamp({withTimezone:true}),
  completedBy: uuid().references(() => users.id),
}, (t) => [uniqueIndex('checkout_refund_key').on(t.order,t.key)]);

export const settlementPeriods = pgTable('settlement_period', {
  cutoff: text().primaryKey(), createdAt: timestamp({withTimezone:true}).notNull().defaultNow(),
});
export const settlementPayouts = pgTable('settlement_payout', {
  id: uuid().defaultRandom().primaryKey(), cutoff:text().notNull().references(() => settlementPeriods.cutoff),
  shop: uuid().notNull().references(() => shops.id), opening:bigint({mode:'number'}).notNull(), net:bigint({mode:'number'}).notNull(),
  paid:bigint({mode:'number'}).notNull(), carry:bigint({mode:'number'}).notNull(), paidAt:timestamp({withTimezone:true}),
}, (t) => [uniqueIndex('settlement_payout_period_shop').on(t.cutoff,t.shop)]);
export const settlementItems = pgTable('settlement_item', {
  id: uuid().defaultRandom().primaryKey(), cutoff:text().notNull().references(() => settlementPeriods.cutoff),
  shop:uuid().notNull().references(() => shops.id), order:uuid().notNull().references(() => checkoutOrders.id),
  key:text().notNull().unique(), refund:uuid().references(() => refunds.id), original:uuid(),
  goods:integer().notNull(), commission:integer().notNull(), net:integer().notNull(),
});

export const events = pgTable('mv_event', {
  id: serial().primaryKey(),
  actor: uuid()
    .notNull()
    .references(() => users.id),
  role: text().notNull(),
  target: text().notNull(),
  before: text().notNull(),
  after: text().notNull(),
  reason: text().notNull(),
  result: text().default('success').notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
export const invitations = pgTable(
  'shop_invitation',
  {
    id: uuid().defaultRandom().primaryKey(),
    shop: uuid()
      .notNull()
      .references(() => shops.id),
    member: uuid()
      .notNull()
      .references(() => users.id),
    role: text().notNull(),
    status: text().notNull(),
  },
  (t) => [
    uniqueIndex('one_active_shop')
      .on(t.member)
      .where(sql`${t.status} = 'active'`),
  ],
);
export const taxonomy=pgTable('catalog_category',{
 id:uuid().primaryKey().defaultRandom(),name:text().notNull().unique(),parent:uuid(),rank:integer().notNull().default(0),
 state:text().notNull().default('active'),author:uuid().references(()=>users.id)
});
export const certificateRequests=pgTable('certificate_request',{
 id:uuid().defaultRandom().primaryKey(),product:uuid().notNull().references(()=>products.id),
 details:jsonb().$type<Record<string,string>>().notNull(),fileKey:text().notNull(),
 submitted:timestamp({withTimezone:true}).defaultNow().notNull(),
 state:text().default('pending').notNull(),reason:text()
});
export const productionSteps=pgTable('production_step',{
 id:uuid().primaryKey().defaultRandom(),lot:uuid().notNull().references(()=>inventoryLots.id),
 producer:uuid().notNull().references(()=>users.id),actor:uuid().notNull().references(()=>users.id),
 day:text().notNull(),made:text().notNull(),description:text().notNull(),region:text().notNull(),alias:text().notNull(),
 fileKey:text().notNull(),assisted:boolean().notNull(),visible:boolean().notNull(),state:text().notNull()
});
export const bookmarks=pgTable('customer_bookmark',{
 owner:uuid().notNull().references(()=>users.id),target:uuid().notNull(),kind:text().notNull()
},t=>[uniqueIndex('unique_bookmark').on(t.owner,t.target,t.kind)]);
export const productQuestions=pgTable('product_question',{
 id:uuid().defaultRandom().primaryKey(),product:uuid().notNull().references(()=>products.id),
 owner:uuid().notNull().references(()=>users.id),body:text().notNull(),askedAt:timestamp({withTimezone:true}).defaultNow().notNull(),
 responder:uuid().references(()=>users.id),answer:text(),answeredAt:timestamp({withTimezone:true})
});
export const dispatchEvents=pgTable('dispatch_event',{
 id:serial().primaryKey(),order:uuid().notNull().references(()=>checkoutOrders.id),key:text().notNull(),
 kind:text().notNull(),at:timestamp({withTimezone:true}).notNull(),message:text().notNull(),actual:jsonb().$type<Record<string,number>>()
},t=>[uniqueIndex('dispatch_once').on(t.order,t.key)]);
type RatingImage={key:string;type:string};
export const ratings=pgTable('purchase_rating',{
 id:uuid().defaultRandom().primaryKey(),order:uuid().notNull().references(()=>checkoutOrders.id),sku:uuid().notNull().references(()=>productSkus.id),
 shop:uuid().notNull().references(()=>shops.id),product:uuid().notNull().references(()=>products.id),
 stars:integer().notNull(),body:text().notNull(),images:jsonb().$type<RatingImage[]>().notNull(),
 created:timestamp({withTimezone:true}).defaultNow().notNull(),edited:timestamp({withTimezone:true}),
 original:jsonb().$type<{stars:number;body:string;images:RatingImage[]}>(),reply:text(),report:text(),hidden:text(),photosApproved:boolean().notNull().default(false)
},t=>[uniqueIndex('rating_per_purchase').on(t.order,t.sku)]);
export const moderationRules=pgTable('moderation_rule',{
 id:uuid().defaultRandom().primaryKey(),kind:text().notNull(),value:text().notNull(),active:boolean().notNull().default(true)
});
export const sanctions=pgTable('sanction',{
 id:uuid().defaultRandom().primaryKey(),shop:uuid().notNull().references(()=>shops.id),product:uuid().notNull().references(()=>products.id),
 severity:text().notNull(),measure:text().notNull(),reason:text().notNull(),evidence:text().notNull(),file:jsonb().$type<RatingImage>(),
 state:text().notNull().default('open'),explanation:text(),attachment:jsonb().$type<RatingImage>(),decision:text(),
 created:timestamp({withTimezone:true}).defaultNow().notNull()
});
export const sanctionOrders=pgTable('sanction_order',{
 sanction:uuid().notNull().references(()=>sanctions.id),order:uuid().notNull().references(()=>checkoutOrders.id),note:text()
},t=>[uniqueIndex('sanction_order_once').on(t.sanction,t.order)]);

// Shared work is keyed by resource and workflow stage, independently of each reader.
export const noticeAssignments = pgTable('notice_assignment', {
  key: text().primaryKey(),
  owner: uuid().notNull().references(() => users.id),
  role: text().notNull(),
  claimedAt: timestamp({withTimezone:true}).notNull().defaultNow(),
});

export const noticeReads = pgTable('notice_read', {
  owner: uuid().notNull().references(() => users.id),
  key: text().notNull(),
  readAt: timestamp({withTimezone:true}).notNull().defaultNow(),
}, t => [uniqueIndex('notice_read_once').on(t.owner,t.key)]);

export const activity = pgTable('dashboard_activity', {
  id: serial().primaryKey(),
  user: uuid().references(()=>users.id),
  lot: uuid().references(()=>inventoryLots.id),
  at: timestamp({withTimezone:true}).notNull().defaultNow(),
});

export const productViews = pgTable('product_view', {
  id: uuid().primaryKey(),
  product: uuid().notNull().references(()=>products.id),
  shop: uuid().notNull().references(()=>shops.id),
  at: timestamp({withTimezone:true}).notNull().defaultNow(),
});

export type EditorialContent = {
  kind: 'article' | 'story' | 'collection' | 'policy' | 'faq';
  title: string;
  body: string;
  province: string;
  shop: string;
  products: string[];
};
export const editorialContent = pgTable('editorial_content', {
  id: uuid().defaultRandom().primaryKey(),
  revision: uuid().defaultRandom().notNull(),
  draft: jsonb().$type<EditorialContent>().notNull(),
  approved: boolean().default(false).notNull(),
  published: jsonb().$type<EditorialContent>(),
  publishedAt: timestamp({ withTimezone: true }),
});
