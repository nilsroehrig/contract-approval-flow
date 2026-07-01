PRAGMA foreign_keys=OFF;
--> statement-breakpoint
CREATE TABLE `customer_segments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `customer_segments`(`id`, `name`) VALUES ('enterprise', 'Enterprise'), ('mid-market', 'Mid-market'), ('public-sector', 'Public sector');
--> statement-breakpoint
CREATE TABLE `__new_customers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`segment_id` text NOT NULL,
	FOREIGN KEY (`segment_id`) REFERENCES `customer_segments`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `__new_customers`(`id`, `name`, `segment_id`) SELECT `id`, `name`, CASE `segment` WHEN 'Enterprise' THEN 'enterprise' WHEN 'Mid-market' THEN 'mid-market' WHEN 'Public sector' THEN 'public-sector' ELSE `segment` END FROM `customers`;
--> statement-breakpoint
DROP TABLE `customers`;
--> statement-breakpoint
ALTER TABLE `__new_customers` RENAME TO `customers`;
--> statement-breakpoint
ALTER TABLE `employees` ADD `served_segment_id` text REFERENCES `customer_segments`(`id`) ON DELETE restrict;
--> statement-breakpoint
UPDATE `employees` SET `served_segment_id` = 'enterprise' WHERE `id` = 'maya-seller';
--> statement-breakpoint
UPDATE `employees` SET `served_segment_id` = 'mid-market' WHERE `id` = 'jonas-seller';
--> statement-breakpoint
PRAGMA foreign_keys=ON;
