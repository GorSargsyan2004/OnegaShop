import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { DownstreamAuthGuard, RolesGuard, Roles } from '@onegashop/shared';
import { CategoryService } from './category.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  ReorderCategoriesDto,
  CreateBrandGroupDto,
  UpdateBrandGroupDto,
  SaveBrandsMenuDto,
} from './dto/category.dto';

@Controller('admin/categories')
@UseGuards(DownstreamAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminCategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  async getAdminTaxonomy() {
    return this.categoryService.getAdminTaxonomy();
  }

  @Post()
  async createCategory(@Body() dto: CreateCategoryDto) {
    return this.categoryService.createCategory(dto);
  }

  @Patch('reorder')
  async reorderCategories(@Body() dto: ReorderCategoriesDto) {
    return this.categoryService.reorderCategories(dto);
  }

  @Put('brands')
  async saveBrandsMenu(@Body() dto: SaveBrandsMenuDto) {
    return this.categoryService.saveBrandsMenu(dto);
  }

  @Post('brand-groups')
  async createBrandGroup(@Body() dto: CreateBrandGroupDto) {
    return this.categoryService.createBrandGroup(dto);
  }

  @Patch('brand-groups/:id')
  async updateBrandGroup(@Param('id') id: string, @Body() dto: UpdateBrandGroupDto) {
    return this.categoryService.updateBrandGroup(id, dto);
  }

  @Delete('brand-groups/:id')
  async deleteBrandGroup(@Param('id') id: string) {
    return this.categoryService.deleteBrandGroup(id);
  }

  @Patch(':id')
  async updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoryService.updateCategory(id, dto);
  }

  @Delete(':id')
  async deleteCategory(@Param('id') id: string) {
    return this.categoryService.deleteCategory(id);
  }
}
