CREATE TABLE `bouncieTokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`accessToken` text NOT NULL,
	`tokenType` varchar(32) DEFAULT 'Bearer',
	`expiresIn` int,
	`authorizationCode` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bouncieTokens_id` PRIMARY KEY(`id`)
);
