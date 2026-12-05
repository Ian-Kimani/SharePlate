import { PartialType } from '@nestjs/swagger';
import { CreateFoodListingDto } from './create-food-listing.dto';

export class UpdateFoodListingDto extends PartialType(CreateFoodListingDto) {}
