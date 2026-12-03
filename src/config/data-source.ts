import "reflect-metadata";
import { DataSource } from "typeorm";
import { buildPostgresOptions } from "./postgres.js";
import { User } from "../entities/User.js";
import { CaseMember } from "../entities/CaseMember.js";
import { Model } from "../entities/Model.js";
import { Category } from "../entities/Category.js";
import { Jurisdiction } from "../entities/Jurisdiction.js";
import { Source } from "../entities/Source.js";
import { ModelSource } from "../entities/ModelSource.js";
import { migrationGlob } from "../scripts/migration-files.js";

const options = buildPostgresOptions();

export const AppDataSource = new DataSource({
    type: "postgres",
    url: options.url,
    synchronize: false,
    logging: false,
    entities: [User, CaseMember, Model, Category, Jurisdiction, Source, ModelSource],
    migrations: [migrationGlob()],
    extra: {
        ssl: options.ssl,
        max: options.max,
        connectionTimeoutMillis: options.connectionTimeoutMillis,
        idleTimeoutMillis: options.idleTimeoutMillis,
    },
});
