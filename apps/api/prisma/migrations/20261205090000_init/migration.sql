-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('DONOR', 'RECIPIENT', 'ADMIN');
CREATE TYPE "OrganizationType" AS ENUM ('RESTAURANT', 'SUPERMARKET', 'BAKERY', 'HOTEL', 'HOUSEHOLD', 'COMMUNITY_GROUP', 'OTHER');
CREATE TYPE "AllergenInfoStatus" AS ENUM ('DECLARED', 'NOT_PROVIDED', 'UNKNOWN');
CREATE TYPE "ListingStatus" AS ENUM ('AVAILABLE', 'FULLY_RESERVED', 'COMPLETED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "ReservationStatus" AS ENUM ('CONFIRMED', 'COLLECTED', 'CANCELLED', 'NO_SHOW');
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');
CREATE TYPE "NotificationType" AS ENUM ('RESERVATION_CREATED', 'RESERVATION_CANCELLED', 'RESERVATION_COLLECTED', 'RESERVATION_NO_SHOW', 'LISTING_DEADLINE', 'REPORT_UPDATE', 'SYSTEM');

-- CreateTable
CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "phone" TEXT,
  "role" "UserRole" NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_role_isActive_idx" ON "users"("role", "isActive");

CREATE TABLE "organizations" (
  "id" UUID NOT NULL,
  "ownerId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "organizationType" "OrganizationType" NOT NULL,
  "contactEmail" TEXT,
  "contactPhone" TEXT,
  "pickupArea" TEXT,
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "organizations_ownerId_key" ON "organizations"("ownerId");
CREATE INDEX "organizations_organizationType_idx" ON "organizations"("organizationType");

CREATE TABLE "categories" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

CREATE TABLE "food_listings" (
  "id" UUID NOT NULL,
  "donorId" UUID NOT NULL,
  "organizationId" UUID,
  "categoryId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl" TEXT,
  "quantityAvailable" INTEGER NOT NULL,
  "quantityUnit" TEXT NOT NULL,
  "preparedAt" TIMESTAMP(3),
  "bestBeforeAt" TIMESTAMP(3),
  "collectionDeadline" TIMESTAMP(3) NOT NULL,
  "pickupArea" TEXT NOT NULL,
  "privatePickupInstructions" TEXT NOT NULL,
  "pickupLatitude" DOUBLE PRECISION,
  "pickupLongitude" DOUBLE PRECISION,
  "storageInstructions" TEXT,
  "allergenInfoStatus" "AllergenInfoStatus" NOT NULL DEFAULT 'NOT_PROVIDED',
  "allergens" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "ListingStatus" NOT NULL DEFAULT 'AVAILABLE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "food_listings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "food_listings_quantityAvailable_check" CHECK ("quantityAvailable" >= 0),
  CONSTRAINT "food_listings_quantityUnit_check" CHECK (length(trim("quantityUnit")) > 0)
);
CREATE INDEX "food_listings_status_collectionDeadline_idx" ON "food_listings"("status", "collectionDeadline");
CREATE INDEX "food_listings_categoryId_status_collectionDeadline_idx" ON "food_listings"("categoryId", "status", "collectionDeadline");
CREATE INDEX "food_listings_donorId_createdAt_idx" ON "food_listings"("donorId", "createdAt");
CREATE INDEX "food_listings_organizationId_idx" ON "food_listings"("organizationId");

CREATE TABLE "reservations" (
  "id" UUID NOT NULL,
  "listingId" UUID NOT NULL,
  "recipientId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "status" "ReservationStatus" NOT NULL DEFAULT 'CONFIRMED',
  "reservationCode" TEXT NOT NULL,
  "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "collectedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "noShowAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reservations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reservations_quantity_check" CHECK ("quantity" > 0)
);
CREATE UNIQUE INDEX "reservations_reservationCode_key" ON "reservations"("reservationCode");
CREATE INDEX "reservations_listingId_status_idx" ON "reservations"("listingId", "status");
CREATE INDEX "reservations_recipientId_status_reservedAt_idx" ON "reservations"("recipientId", "status", "reservedAt");

CREATE TABLE "user_preferences" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "preferredCategories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "excludedAllergens" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "preferredRadiusKm" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_preferences_radius_check" CHECK ("preferredRadiusKm" IS NULL OR "preferredRadiusKm" > 0)
);
CREATE UNIQUE INDEX "user_preferences_userId_key" ON "user_preferences"("userId");

CREATE TABLE "reports" (
  "id" UUID NOT NULL,
  "reporterId" UUID NOT NULL,
  "listingId" UUID,
  "reportedUserId" UUID,
  "reason" TEXT NOT NULL,
  "description" TEXT,
  "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
  "reviewedById" UUID,
  "resolutionNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "reports_status_createdAt_idx" ON "reports"("status", "createdAt");
CREATE INDEX "reports_reporterId_idx" ON "reports"("reporterId");

CREATE TABLE "notifications" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "notifications_userId_isRead_createdAt_idx" ON "notifications"("userId", "isRead", "createdAt");

CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL,
  "actorId" UUID,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_targetType_targetId_createdAt_idx" ON "audit_logs"("targetType", "targetId", "createdAt");
CREATE INDEX "audit_logs_actorId_createdAt_idx" ON "audit_logs"("actorId", "createdAt");

-- Foreign keys
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "food_listings" ADD CONSTRAINT "food_listings_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "food_listings" ADD CONSTRAINT "food_listings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "food_listings" ADD CONSTRAINT "food_listings_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "food_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "food_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reportedUserId_fkey" FOREIGN KEY ("reportedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
