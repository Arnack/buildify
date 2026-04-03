# Technical Specification: Buildify Partner Program

## 1. Overview

### Purpose
The partner program incentivizes user acquisition and order volume growth through a two-tier referral system. Partners earn commissions from referred users' activity; managers earn commissions from their sub-partners' earnings.

### Currency
All financial operations use **AED** (United Arab Emirates Dirham). Internal storage uses **fils** (1 AED = 100 fils) for precision.

### Roles & Hierarchy

| Role | partner_level | user.type | Description |
|------|--------------|-----------|-------------|
| Manager | 1 | 3 | Manages sub-partners, earns tiered commission on their earnings |
| Partner | 2 | 4 | Refers users directly, earns commission on their activity |

**Hierarchy:** Manager -> Partner(s) -> Referred Users

Each partner has a unique `partner_id` (format: `P` + 8 random uppercase characters, e.g. `PABCD1234`).

### Manager Tier System

| Tier | Revenue Threshold | Commission Rate |
|------|-------------------|----------------|
| 1 (Silver) | 0 - 39,999 AED | 10% |
| 2 (Gold) | 40,000 - 119,999 AED | 15% |
| 3 (Platinum) | 120,000+ AED | 20% |

Revenue = cumulative sum of all sub-partners' earnings. Tier upgrades are automatic and recorded in `manager_level_history`.

**Activity Bonus:** +5% on base commission when >= 70% of sub-partners had rewards in the current month.

---

## 2. Mechanics

### Becoming a Partner
- Manager creates a sub-partner via `POST /partner/create-sub-partner` (name, email, phone)
- System generates partner_id, creates user account with random password
- New partner receives referral link and credentials

### Referral Link & QR Code
- **Web link:** `https://buildlify.site/ref/{partner_id}`
- **Mobile deep link:** `buildlify://ref/{partner_id}`
- **QR code:** Generated via qrserver.com API (`GET /partner/qr-code`)
- Link handler (`GET /ref/{partnerId}`) logs click (IP, user-agent, source) and redirects to app store or deep link

### Registration via Referral
When a user registers with a partner_id (`PartnerProgramService::handleUserRegistration`):
1. User record updated: `partner_id`, `referred_at`, `referral_source` set
2. **Registration reward** created: 50 AED (fixed, from `config('partner.registration_bonus')`)
3. Partner stats updated (total_referrals incremented)
4. If partner has a manager, manager stats updated too

### Reward Triggers

| Event | Reward Type | Calculation | Who Gets Rewarded |
|-------|------------|-------------|-------------------|
| New user registers via link | `registration` | Fixed 50 AED | Partner |
| User's first order | `first_order` | partner.reward_value% of order amount | Partner + Manager |
| Order commission earned | `commission` | partner.reward_value% of commission | Partner + Manager |
| User tops up wallet | `top_up` | partner.reward_value% of amount | Partner + Manager |

Default `reward_value` = 5%. Can be overridden per partner via `custom_conditions` JSON.

### Manager Reward Calculation
On each partner reward, if partner has a manager:
```
base_commission = partner_reward * manager.current_rate%
activity_bonus  = base_commission * 5%  (if activity >= 70%)
total           = base_commission + activity_bonus
```
Recorded in `manager_rewards` with full breakdown (partner_earnings, commission_rate, activity fields).

### Reward Status Flow
`pending` -> `approved` (auto if `auto_approve=true`) -> `paid`

Can also be `cancelled` at any stage.

---

## 3. Financial Model

### Reward Rates
| Parameter | Value | Source |
|-----------|-------|--------|
| Default partner rate | 5% | `config('partner.default_reward_rate')` |
| Registration bonus | 50 AED | `config('partner.registration_bonus')` |
| Manager base rate | 10% | `config('partner.manager_base_rate')` |
| Manager tier 2 rate | 15% | `config('partner.manager_tier2_rate')` |
| Manager tier 3 rate | 20% | `config('partner.manager_tier3_rate')` |
| Activity bonus | +5% | `config('partner.manager_activity_bonus')` |
| Activity threshold | 70% | `config('partner.manager_activity_threshold')` |
| Executor balance payout bonus | +10% | `config('partner.executor_balance_bonus')` |

### Withdrawal
- **Minimum:** 100 AED (`config('partner.min_payout')`)
- **Method:** Stripe Connect transfer
- **Payout bonus:** +10% if funds go to executor wallet balance instead of bank
- **Flow:** `Partner::withdraw()` creates `PartnerWithdrawal` record, decrements `balance_aed`, `PartnerPayoutService::processWithdrawal()` executes Stripe transfer
- **Status flow:** `pending` -> `processing` -> `completed` | `failed`
- **On failure:** funds returned to partner balance

### Fraud Prevention
- Max 5 registrations per IP (`config('partner.max_registrations_per_ip')`)
- Suspicious activity threshold: 10 events
- Analytics retention: 365 days

---

## 4. API Endpoints

All endpoints require `auth:sanctum` middleware.

### Partner Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/partner/dashboard` | Main dashboard with stats & manager level |
| GET | `/api/partner/referrals` | Paginated referral list |
| GET | `/api/partner/sub-partners` | Manager's sub-partners list |
| POST | `/api/partner/create-sub-partner` | Create new sub-partner (managers) |
| POST | `/api/partner/withdraw` | Request withdrawal (min 100 AED) |
| GET | `/api/partner/withdrawals` | Withdrawal history |
| GET | `/api/partner/qr-code` | Referral QR code URL |

### Legacy Partner

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/partner/stats` | Partner statistics |
| POST | `/api/partner/payout` | Request payout (legacy) |
| POST | `/api/partner/register-user` | Register user via partner |

### Referral (Non-partner Users)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/referrals/my-referrals` | User's referrals list |
| GET | `/api/referrals/my-code` | User's referral code |

### Key Response: `GET /api/partner/dashboard`

**Query params:** `period` (all_time|this_month|last_month|custom), `start_date`, `end_date`

```json
{
  "success": true,
  "result": {
    "partner": {
      "id": 1, "name": "...", "partner_id": "PABCD1234",
      "level": 1, "level_label": "Manager",
      "balance_aed": 500.00, "total_earned_aed": 2000.00,
      "total_withdrawn_aed": 1500.00,
      "referral_link": "https://buildlify.site/ref/PABCD1234",
      "stripe_connected": true
    },
    "stats": {
      "total_referrals": 50, "active_referrals": 30,
      "period_earnings": 200.00, "this_month_earnings": 150.00,
      "last_month_earnings": 180.00, "earnings_growth": -16.67
    },
    "manager_level": {
      "level": 2, "current_rate": 15.0,
      "activity_bonus": 5.0, "effective_rate": 20.0,
      "progress": { "level": 2, "current": 80000, "target": 120000, "progress": 66.67, "next_level_rate": 20.0 },
      "activity": { "total": 10, "active": 8, "rate": 80.0, "bonus_active": true },
      "total_revenue": 80000.00
    }
  }
}
```

---

## 5. Data Schema

### Table Relationships

```
managers (legacy)
    |
    v
partners ──────────────> users (via user_id)
    |                        ^
    |-- partner_rewards ─────┘ (via user_id = referred user)
    |       |
    |       └── orders (via order_id)
    |
    |-- partner_withdrawals
    |
    |-- manager_rewards (manager_id -> partners.id)
    |       |
    |       └── partner_rewards (via partner_reward_id)
    |
    └-- manager_level_history (manager_id -> partners.id)

referral_codes ──> users (via user_id)
referrals ──> users (referrer_id, referred_id)
referral_transactions ──> referrals, users
referral_settings (singleton config)
```

### Key Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `partners` | Partner accounts | partner_id, user_id, partner_level, balance_aed, reward_type/value, manager_level, current_reward_rate, activity_bonus_rate |
| `partner_rewards` | Individual reward records | partner_id, reward_type, base_amount, reward_rate, reward_amount, amount_fils, status |
| `partner_withdrawals` | Payout requests | partner_id, amount_aed, amount_fils, method, stripe_transfer_id, status |
| `manager_rewards` | Manager commission records | manager_id, partner_id, commission_rate, commission_amount, activity_bonus_rate/amount, total_amount |
| `manager_level_history` | Tier change audit | manager_id, old_level, new_level, old_rate, new_rate, revenue_at_change |
| `referral_codes` | User referral codes | code (8 chars), user_id, is_active |
| `referrals` | Referral relationships | referrer_id, referred_id, status |
| `referral_settings` | Program config | cashback_percentage (10%), min/max amounts, program_enabled |

---

## 6. Mobile Interface

### PartnerDashboard (`src/screens/PartnerDashboard.js`, 3775 lines)
- **Stats cards:** balance, total earned, total withdrawn, referral counts
- **Period selector:** all_time, this_month, last_month, custom date range
- **Referral link & QR code:** copy/share functionality with QR modal
- **Referrals list modal:** paginated, filterable (all/active), shows name, status, earnings
- **Avatar management:** upload/change partner avatar
- **Withdrawal:** request payout button

### ManagerDashboard (`src/screens/ManagerDashboard.js`, 3796 lines)
- Same layout as PartnerDashboard plus:
- **Manager level badge:** tier (1/2/3) with gradient, shows current_rate, activity_bonus, effective_rate, progress bar
- **Sub-partners modal:** paginated list with per-partner stats, filterable (all/active_this_month)
- **Create sub-partner:** form to add new partner under manager
- **Commission breakdown:** base rate + activity bonus = effective rate

### ManagerLevelBadge (`src/components/ManagerLevelBadge.js`)
- Displays tier level with color-coded gradient
- Shows: current_rate, activity_bonus, effective_rate, progress to next tier
- Interactive info modal with tier details

### Referrals Screen (`src/screens/Referrals.js`)
- For non-partner users (regular referral program)
- Shows: referral code (copy/share), stats (invited/active/earnings)
- Cashback info, bonus balance with "Use for Payment" option
- Paginated referrals list with status badges
