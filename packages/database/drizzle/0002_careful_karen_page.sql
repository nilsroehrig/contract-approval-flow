CREATE TABLE `contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`approver_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`details` text NOT NULL,
	FOREIGN KEY (`author_id`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`approver_id`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE restrict
);
