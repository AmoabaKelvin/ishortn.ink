CREATE TABLE `CheckoutFeedback` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`userId` varchar(32) NOT NULL,
	`checkoutStartId` bigint unsigned NOT NULL,
	`reason` varchar(32) NOT NULL,
	`detail` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `CheckoutFeedback_id` PRIMARY KEY(`id`),
	CONSTRAINT `CheckoutFeedback_checkoutStartId_unique` UNIQUE(`checkoutStartId`)
);
--> statement-breakpoint
CREATE INDEX `checkoutFeedback_userId_idx` ON `CheckoutFeedback` (`userId`);