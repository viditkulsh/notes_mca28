-- Q5) TRG_VEHICLE_REG_CHK : stop duplicate reg plate / chassis in FLEET_VEHICLES

drop table if exists FLEET_VEHICLES;

create table FLEET_VEHICLES (
    veh_id     int primary key,
    reg_plate  varchar(20),
    chassis_no varchar(25),
    model_name varchar(30),
    depot      varchar(20)
);

create or replace function fn_vehicle_reg_chk()
returns trigger
language plpgsql
as $$
begin
    -- normalize = remove spaces and '-' , then upper case
    if exists (select 1 from FLEET_VEHICLES
               where upper(replace(replace(reg_plate, ' ', ''), '-', ''))
                         = upper(replace(replace(new.reg_plate, ' ', ''), '-', ''))
                  or upper(replace(replace(chassis_no, ' ', ''), '-', ''))
                         = upper(replace(replace(new.chassis_no, ' ', ''), '-', ''))) then
        raise exception '-20103: Vehicle with same Reg Plate or Chassis No already exists';
    end if;

    return new;
end;
$$;

create trigger TRG_VEHICLE_REG_CHK
before insert on FLEET_VEHICLES
for each row
execute function fn_vehicle_reg_chk();

-- valid inserts
insert into FLEET_VEHICLES values (1, 'MH12AB1234', 'MA3EWDE1S00123456', 'Tata Ace',  'Pune');
insert into FLEET_VEHICLES values (2, 'MH14CD5678', 'MA3EWDE1S00654321', 'Eicher 14', 'PCMC');

-- invalid : same plate written as 'mh 12-ab 1234'
insert into FLEET_VEHICLES values (3, 'mh 12-ab 1234', 'MA3EWDE1S00999999', 'Tata Ace', 'Pune');

-- invalid : same chassis in lower case
insert into FLEET_VEHICLES values (4, 'MH01ZZ0001', 'ma3ewde1s00654321', 'Ashok Leyland', 'Mumbai');

select * from FLEET_VEHICLES;
