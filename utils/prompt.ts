// SQL Editor prompt template for Postgres schema guidance

export const BASE_TEMPLATE = `# Postgres SQL 
Table 'user'
  #column_name: description
  id: BIGINT, primary key, autoIncrement, not null
  phone: STRING(20), unique (phone_UNIQUE), nullable
  app_action: TEXT, nullable
  email: STRING(45), nullable
  usertype: INTEGER, not null, default 3
  gotra: TEXT, nullable
  dob: DATE, nullable
  tob: DATE, nullable
  pob: TEXT, nullable
  countrycode: TEXT, nullable, default 'in'
  profile_verified: BOOLEAN, not null, default false
  gender: INTEGER, nullable
  platform: STRING(50), nullable
  fcm: TEXT, nullable
  fullname: TEXT, nullable
  utm: JSON, nullable
  location: JSON, nullable
  isd_code: STRING(10), not null, default '+91'
  device: TEXT, nullable
  gauth: BOOLEAN, not null, default false
  gauth_payload: JSON, nullable
  dodo_customer_id: TEXT, nullable
  current_active_session: TEXT, nullable
  createdAt: TIMESTAMP, managed by Sequelize (timestamps: true)
  updatedAt: TIMESTAMP, managed by Sequelize (timestamps: true)
  deletedAt: TIMESTAMP, managed by Sequelize (paranoid: true soft-delete)

Table 'orders'
  #column_name: description
  id: Primary key (BIGINT)
  cart_id: Cart id (FK)
  coupon_id: Coupon id (FK)
  invoice_url: Invoice URL
  transaction_id: Payment transaction id
  status: Order status (text)
  cart_data: Cart JSON snapshot
  address_id: Shipping address id (FK)
  user_id: FK to user.id
  is_cod: Cash on delivery flag
  name: Devotee/name for the order
  gotra: Gotra (text)
  pooja_starting_at: Pooja start time (DATE)
  type: Order type (text)
  pooja_id: Pooja id (FK)
  amount: Order amount (INTEGER)
  puja_status: Pooja status (text)
  puja_video: Pooja video URL
  puja_certificate: Pooja certificate URL
  sankalp_time: Sankalp time (text)
  createdAt: Row creation timestamp
  updatedAt: Row update timestamp
  deletedAt: Soft delete timestamp (paranoid)

tips: orders.user_id = user.id
tips: table name user is reserved; quote as "user" in SQL
`;

export const getSQLEditorPrompt = ({question, sql}: { question: string, sql: string, histories?: [] }) => {
  return `${BASE_TEMPLATE}
# Question:
# ${question}?
# Limit not more than 100 rows
---SQL---
${sql}`
}
