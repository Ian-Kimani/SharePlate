-- Add a reversible pause state for donor-managed listings.
ALTER TYPE "ListingStatus" ADD VALUE 'PAUSED';
