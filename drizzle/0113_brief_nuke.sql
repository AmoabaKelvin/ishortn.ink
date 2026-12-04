CREATE TABLE `LinkSafetyReview` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`userId` varchar(32) NOT NULL,
	`url` text NOT NULL,
	`outcome` varchar(32) NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`resolvedAt` timestamp,
	`resolvedByUserId` varchar(32),
	CONSTRAINT `LinkSafetyReview_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `LinkCreationFailure` ADD `userId` varchar(32);--> statement-breakpoint
ALTER TABLE `LinkCreationFailure` ADD `host` varchar(255);--> statement-breakpoint
ALTER TABLE `LinkCreationFailure` ADD `outcome` varchar(32);--> statement-breakpoint
CREATE INDEX `userId_createdAt_idx` ON `LinkSafetyReview` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `status_createdAt_idx` ON `LinkSafetyReview` (`status`,`createdAt`);