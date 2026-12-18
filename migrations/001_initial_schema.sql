BEGIN;

CREATE TABLE public.users (
    user_id uuid DEFAULT gen_random_uuid() NOT NULL,
    username character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT users_pkey PRIMARY KEY (user_id),
    CONSTRAINT users_username_key UNIQUE (username),
    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE public.urls (
    url_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    original_url text NOT NULL,
    short_code character varying(20) NOT NULL,
    clicks integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT urls_pkey PRIMARY KEY (url_id),
    CONSTRAINT urls_short_code_key UNIQUE (short_code),
    CONSTRAINT urls_user_id_fkey FOREIGN KEY (user_id)
        REFERENCES public.users (user_id)
);

COMMIT;
