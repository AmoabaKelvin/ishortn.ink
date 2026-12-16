CREATE TABLE `HeldVisit` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kind` enum('link','bio') NOT NULL,
	`linkId` int,
	`bioPageId` int,
	`ownerId` varchar(32) NOT NULL,
	`visitId` char(36) NOT NULL,
	`ipHash` char(64) NOT NULL,
	`device` varchar(255),
	`browser` varchar(255),
	`os` varchar(255),
	`model` varchar(255) DEFAULT '',
	`referer` varchar(255),
	`country` varchar(255),
	`city` varchar(255),
	`continent` varchar(255) DEFAULT 'N/A',
	`matchedGeoRuleId` int,
	`automated` boolean,
	`verifiedAt` timestamp,
	`createdAt` timestamp NOT NULL,
	CONSTRAINT `HeldVisit_id` PRIMARY KEY(`id`),
	CONSTRAINT `heldVisit_visitId_idx` UNIQUE(`visitId`)
);
--> statement-breakpoint
ALTER TABLE `MonthlyUsageSnapshot` ADD `heldEventCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `User` ADD `heldEventCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `heldVisit_ownerId_createdAt_idx` ON `HeldVisit` (`ownerId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `heldVisit_linkId_idx` ON `HeldVisit` (`linkId`);--> statement-breakpoint
CREATE INDEX `heldVisit_bioPageId_idx` ON `HeldVisit` (`bioPageId`);--> statement-breakpoint
CREATE INDEX `heldVisit_createdAt_idx` ON `HeldVisit` (`createdAt`);