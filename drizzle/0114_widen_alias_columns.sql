ALTER TABLE `LinkPreviousAddress` MODIFY COLUMN `alias` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `ReservedAlias` MODIFY COLUMN `alias` varchar(255) NOT NULL;