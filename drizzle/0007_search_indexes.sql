CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
DROP INDEX "items_user_id_idx";--> statement-breakpoint
DROP INDEX "items_user_status_idx";--> statement-breakpoint
DROP INDEX "items_user_expiration_idx";--> statement-breakpoint
DROP INDEX "recipe_ingredients_name_idx";--> statement-breakpoint
DROP INDEX "waste_log_user_id_idx";--> statement-breakpoint
CREATE INDEX "recipe_ingredients_name_trgm_idx" ON "recipe_ingredients" USING gin ("ingredient_name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "recipes_name_trgm_idx" ON "recipes" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "recipes_description_trgm_idx" ON "recipes" USING gin ("description" gin_trgm_ops);