// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Testnet prototype. Not audited.
contract SecondKey {
    uint256 public constant WINDOW = 1 hours;
    uint256 public constant CHANGE_DELAY = 24 hours;
    struct Payment { address sender; address to; address guardian; uint256 amount; uint256 deadline; uint8 status; } // 0 held, 1 sent, 2 returned

    mapping(address => address) public guardianOf;
    mapping(address => address) public nextGuardian;
    mapping(address => uint256) public changeAt;
    Payment[] public payments;

    function setGuardian(address g) external {
        require(g != address(0) && g != msg.sender, "bad guardian");
        if (guardianOf[msg.sender] == address(0)) {
            guardianOf[msg.sender] = g;
        } else {
            nextGuardian[msg.sender] = g;
            changeAt[msg.sender] = block.timestamp + CHANGE_DELAY;
        }
    }

    function confirmGuardian() external {
        require(changeAt[msg.sender] != 0 && block.timestamp >= changeAt[msg.sender], "wait 24h");
        guardianOf[msg.sender] = nextGuardian[msg.sender];
        changeAt[msg.sender] = 0;
    }

    function lock(address to) external payable {
        address g = guardianOf[msg.sender];
        require(g != address(0), "set guardian first");
        require(msg.value > 0 && to != address(0) && to != g, "bad payment");
        payments.push(Payment(msg.sender, to, g, msg.value, block.timestamp + WINDOW, 0));
    }

    function approve(uint256 id) external {
        Payment storage p = payments[id];
        require(msg.sender == p.guardian, "only guardian");
        require(p.status == 0 && block.timestamp < p.deadline, "not open");
        p.status = 1;
        _send(p.to, p.amount);
    }

    function refund(uint256 id) external {
        Payment storage p = payments[id];
        require(p.status == 0, "closed");
        require(msg.sender == p.sender || msg.sender == p.guardian || block.timestamp >= p.deadline, "not allowed");
        p.status = 2;
        _send(p.sender, p.amount);
    }

    function count() external view returns (uint256) { return payments.length; }

    function _send(address to, uint256 amount) private {
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "transfer failed");
    }
}
