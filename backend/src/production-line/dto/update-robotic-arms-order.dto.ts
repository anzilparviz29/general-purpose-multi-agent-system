import { IsArray, IsNotEmpty, IsString, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for a single robotic arm order update
 */
class RoboticArmOrderItem {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsInt()
  sortOrder: number;
}

/**
 * DTO for updating the order of robotic arms in a production line
 */
export class UpdateRoboticArmsOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoboticArmOrderItem)
  roboticArms: RoboticArmOrderItem[];
}
