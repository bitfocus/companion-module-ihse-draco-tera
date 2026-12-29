# IHSE Draco tera

Switches connections on an IHSE Draco tera KVM matrix over the network (port 5555).

## Setup

Enter the address of the matrix, not the address of a computer that runs the Tera Tool.

In the settings of the matrix, turn on **Enable LAN Echo**.
IHSE recommends it when the matrix is controlled over the network.

The matrix closes a connection that is idle for a minute. Turn on **Keep the connection open** to prevent that.

## Actions

Each kind of connection can be set in three ways:

| Kind                               | By number                                | By port                                            | By name                                            |
| ---------------------------------- | ---------------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| CPU to CON                         | Set Connection CPU > CON                 | Set Connection CPU > CON Port Mode                 | Set Connection CPU > CON Name Mode                 |
| CON to CPU, both ways              | Set Connection CON > CPU (bidirectional) | Set Connection CON > CPU (bidirectional) Port Mode | Set Connection CON > CPU (bidirectional) Name Mode |
| Full access, video only or private | Set extended connection                  | -                                                  | Set extended connection Name Mode                  |

- The numbers can come from variables: switch the option to an expression, for example `$(custom:cpu)`.
- The Name Mode actions list the devices that are online. Use **Refresh extender list** after changing devices.
- In the actions by number, the device name is only a note for yourself.

## Limits

There are no feedbacks. The connection log shows a warning when the matrix refuses a command.
